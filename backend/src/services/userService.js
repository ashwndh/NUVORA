import crypto from "crypto";
import User from "../models/userModel.js";
import Order from "../models/orderModel.js";
import OTP from "../models/otpModel.js";
import ReferralSettings from "../models/referralSettingsModel.js";
import { sendOtpEmail } from "./emailService.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import s3Client from "../config/s3.js";
import { getSignedS3Url, stripS3Query } from "../utils/s3Helper.js";
import { isValidIndianPhone } from "../utils/phoneValidator.js";

//  6-digit OTP generator
const generateOtpNumber = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Credit ₹500 referral reward after the 24-hour return window.
const processReferralRewardsForUser = async (user) => {
  const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const creditPair = async (invitee, inviterId) => {
    const deliveredOrder = await Order.findOne({
      user: invitee._id,
      orderStatus: "Delivered",
      deliveredAt: { $lte: cutoff },
      "items.itemStatus": "Active",
    });
    if (!deliveredOrder) return;

    const settings = (await ReferralSettings.findOne()) || {
      referrerReward: 500,
      referredUserReward: 500,
      maxRewardsPerUser: 10,
    };

    if (settings.referredUserReward > 0) {
      invitee.walletBalance =
        (invitee.walletBalance || 0) + settings.referredUserReward;
      invitee.walletTransactions.push({
        amount: settings.referredUserReward,
        type: "credit",
        description: "Referral welcome bonus (1st order completed)",
        orderId: deliveredOrder.orderId,
      });
    }
    invitee.referralRewardClaimed = true;
    await invitee.save();

    const inviter = await User.findById(inviterId);
    if (inviter && settings.referrerReward > 0) {
      const rewardCount = (inviter.walletTransactions || []).filter((t) =>
        t.description?.startsWith("Referral reward for inviting"),
      ).length;
      if (rewardCount < (settings.maxRewardsPerUser || 10)) {
        inviter.walletBalance =
          (inviter.walletBalance || 0) + settings.referrerReward;
        inviter.walletTransactions.push({
          amount: settings.referrerReward,
          type: "credit",
          description: `Referral reward for inviting ${invitee.name}`,
          orderId: deliveredOrder.orderId,
        });
        await inviter.save();
      }
    }
  };

  if (user.referredBy && !user.referralRewardClaimed) {
    await creditPair(user, user.referredBy);
  }

  const pendingInvitees = await User.find({
    referredBy: user._id,
    referralRewardClaimed: false,
  });
  for (const invitee of pendingInvitees) {
    await creditPair(invitee, user._id);
  }
};

//get User Profile
export const getUserProfileService = async (userId) => {
  let user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  if (!user.referralCode) {
    user.referralCode = `NUV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
    await user.save();
  }

  await processReferralRewardsForUser(user);
  user = await User.findById(userId);

  const userObj = user.toObject();
  if (userObj.profileImage) {
    userObj.profileImage = await getSignedS3Url(userObj.profileImage);
  }
  const hasPassword = Boolean(user.password);
  delete userObj.password;

  return {
    ...userObj,
    hasPassword,
  };
};

// update profile
export const updateUserProfileService = async (
  userId,
  { name, phone, profileImage },
) => {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  if (name) user.name = name;
  if (phone) user.phone = phone;
  if (profileImage !== undefined) user.profileImage = profileImage;

  const updatedUser = await user.save();
  return updatedUser;
};

//Change Password
export const changePasswordService = async (
  userId,
  { currentPassword, newPassword },
) => {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  if (!user.password) {
    const err = new Error(
      "Accounts created with Google do not have a password and cannot change password.",
    );
    err.statusCode = 400;
    throw err;
  }

  if (!currentPassword || !newPassword) {
    const err = new Error("Please enter both current and new password");
    err.statusCode = 400;
    throw err;
  }

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    const err = new Error("Current password is incorrect");
    err.statusCode = 400;
    throw err;
  }

  if (newPassword !== newPassword.trim()) {
    const err = new Error("New password cannot start or end with spaces");
    err.statusCode = 400;
    throw err;
  }

  if (newPassword.replace(/\s/g, "").length < 6) {
    const err = new Error(
      "New password must contain at least 6 characters (excluding spaces)",
    );
    err.statusCode = 400;
    throw err;
  }

  if (currentPassword === newPassword) {
    const err = new Error(
      "New password cannot be the same as current password",
    );
    err.statusCode = 400;
    throw err;
  }

  if (newPassword.length > 32) {
    const err = new Error("New password cannot exceed 32 characters");
    err.statusCode = 400;
    throw err;
  }

  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{6,}$/;
  if (!passwordRegex.test(newPassword)) {
    const err = new Error(
      "New password must be at least 6 characters and contain uppercase, lowercase, number, and a special character",
    );
    err.statusCode = 400;
    throw err;
  }

  user.password = newPassword;
  await user.save();
  return { message: "Password changed successfully" };
};

// send current rmail OTP
export const sendCurrentEmailOtpService = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  if (!user.password) {
    const err = new Error(
      "Google-authenticated accounts cannot change their email.",
    );
    err.statusCode = 400;
    throw err;
  }

  const otp = generateOtpNumber();
  await OTP.deleteMany({ email: user.email, type: "current_email_verify" });
  await OTP.create({ email: user.email, otp, type: "current_email_verify" });

  await sendOtpEmail(user.email, otp, "Verify Current Email for Email Change");
  console.log(`CURRENT EMAIL OTP FOR ${user.email}: ${otp}`);

  return { email: user.email };
};

// verify current email OTP
export const verifyCurrentEmailOtpService = async (userId, otp) => {
  if (!otp) {
    const err = new Error("Please enter the OTP");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findById(userId);
  const otpRecord = await OTP.findOne({
    email: user.email,
    otp,
    type: "current_email_verify",
  });

  if (!otpRecord) {
    const err = new Error("Invalid or expired OTP");
    err.statusCode = 400;
    throw err;
  }

  await OTP.deleteOne({ _id: otpRecord._id });
  return {
    message: "Current email verified. You may now enter your new email.",
  };
};

// send new email OTP
export const sendEmailChangeOtpService = async (userId, newEmail) => {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  if (!user.password) {
    const err = new Error(
      "Accounts created with Google cannot change their email address.",
    );
    err.statusCode = 400;
    throw err;
  }

  if (!newEmail) {
    const err = new Error("Enter the new email");
    err.statusCode = 400;
    throw err;
  }

  const cleanNewEmail = newEmail.trim().toLowerCase();
  const currentEmail = user.email.trim().toLowerCase();

  if (cleanNewEmail === currentEmail) {
    const err = new Error("New email cannot be the same as your current email");
    err.statusCode = 400;
    throw err;
  }

  const emailExists = await User.findOne({ email: cleanNewEmail });
  if (emailExists) {
    const err = new Error("Email is already registered with another account");
    err.statusCode = 400;
    throw err;
  }

  const otp = generateOtpNumber();
  await OTP.deleteMany({ email: newEmail, type: "email_change" });
  await OTP.create({ email: newEmail, otp, type: "email_change" });

  await sendOtpEmail(newEmail, otp, "Email Change Verification");
  return { newEmail };
};

//verify new email OTP & update email
export const verifyEmailChangeOtpService = async (
  userId,
  { newEmail, otp },
) => {
  if (!newEmail || !otp) {
    const err = new Error("Enter email and OTP");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  const cleanNewEmail = newEmail.trim().toLowerCase();
  const currentEmail = user.email.trim().toLowerCase();

  if (cleanNewEmail === currentEmail) {
    const err = new Error("New email cannot be the same as your current email");
    err.statusCode = 400;
    throw err;
  }

  const otpRecord = await OTP.findOne({
    email: cleanNewEmail,
    otp,
    type: "email_change",
  });
  if (!otpRecord) {
    const err = new Error("Invalid or expired OTP");
    err.statusCode = 400;
    throw err;
  }

  user.email = cleanNewEmail;
  await user.save();
  await OTP.deleteOne({ _id: otpRecord._id });

  return { email: user.email };
};

//-----address management

// add address
export const addAddressService = async (userId, addressData) => {
  const { fullName, phone, streetAddress, city, state, pincode, isDefault } =
    addressData;

  const trimmedName = (fullName || "").trim();
  const trimmedPhone = (phone || "").trim();
  const trimmedStreet = (streetAddress || "").trim();
  const trimmedCity = (city || "").trim();
  const trimmedState = (state || "").trim();
  const trimmedPin = (pincode || "").trim();

  if (
    !trimmedName ||
    !trimmedPhone ||
    !trimmedStreet ||
    !trimmedCity ||
    !trimmedState ||
    !trimmedPin
  ) {
    const err = new Error("All address fields are required");
    err.statusCode = 400;
    throw err;
  }

  if (
    trimmedName.length < 3 ||
    trimmedName.length > 30 ||
    !/^[A-Za-z\s]+$/.test(trimmedName)
  ) {
    const err = new Error(
      "Name must be between 3 and 30 characters and contain letters only",
    );
    err.statusCode = 400;
    throw err;
  }
  if (!isValidIndianPhone(trimmedPhone)) {
    const err = new Error("Please enter a valid Indian 10-digit mobile number");
    err.statusCode = 400;
    throw err;
  }

  if (trimmedStreet.length < 5 || trimmedStreet.length > 100) {
    const err = new Error(
      "Street address must be between 5 and 100 characters",
    );
    err.statusCode = 400;
    throw err;
  }

  if (
    trimmedCity.length < 2 ||
    trimmedCity.length > 30 ||
    !/^[A-Za-z\s]+$/.test(trimmedCity)
  ) {
    const err = new Error(
      "City must be between 2 and 30 characters and contain letters only",
    );
    err.statusCode = 400;
    throw err;
  }

  if (
    trimmedState.length < 2 ||
    trimmedState.length > 30 ||
    !/^[A-Za-z\s]+$/.test(trimmedState)
  ) {
    const err = new Error(
      "State must be between 2 and 30 characters and contain letters only",
    );
    err.statusCode = 400;
    throw err;
  }

  if (!/^[1-9][0-9]{5}$/.test(trimmedPin)) {
    const err = new Error("Please enter a valid 6-digit postal pincode");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  if (isDefault) {
    user.addresses.forEach((addr) => (addr.isDefault = false));
  }

  const shouldBeDefault =
    user.addresses.length === 0 ? true : isDefault || false;
  user.addresses.push({
    fullName: trimmedName,
    phone: trimmedPhone,
    streetAddress: trimmedStreet,
    city: trimmedCity,
    state: trimmedState,
    pincode: trimmedPin,
    isDefault: shouldBeDefault,
  });

  await user.save();
  return user.addresses;
};

// update Address
export const updateAddressService = async (userId, addressId, addressData) => {
  const { fullName, phone, streetAddress, city, state, pincode, isDefault } =
    addressData;

  const trimmedName = (fullName || "").trim();
  const trimmedPhone = (phone || "").trim();
  const trimmedStreet = (streetAddress || "").trim();
  const trimmedCity = (city || "").trim();
  const trimmedState = (state || "").trim();
  const trimmedPin = (pincode || "").trim();

  if (
    !trimmedName ||
    !trimmedPhone ||
    !trimmedStreet ||
    !trimmedCity ||
    !trimmedState ||
    !trimmedPin
  ) {
    const err = new Error("All address fields are required");
    err.statusCode = 400;
    throw err;
  }

  if (
    trimmedName.length < 3 ||
    trimmedName.length > 30 ||
    !/^[A-Za-z\s]+$/.test(trimmedName)
  ) {
    const err = new Error(
      "Name must be between 3 and 30 characters and contain letters only",
    );
    err.statusCode = 400;
    throw err;
  }

  if (!/^[6-9]\d{9}$/.test(trimmedPhone)) {
    const err = new Error(
      "Please enter a valid 10-digit mobile number (starts with 6-9)",
    );
    err.statusCode = 400;
    throw err;
  }

  if (trimmedStreet.length < 5 || trimmedStreet.length > 100) {
    const err = new Error(
      "Street address must be between 5 and 100 characters",
    );
    err.statusCode = 400;
    throw err;
  }

  if (
    trimmedCity.length < 2 ||
    trimmedCity.length > 30 ||
    !/^[A-Za-z\s]+$/.test(trimmedCity)
  ) {
    const err = new Error(
      "City must be between 2 and 30 characters and contain letters only",
    );
    err.statusCode = 400;
    throw err;
  }

  if (
    trimmedState.length < 2 ||
    trimmedState.length > 30 ||
    !/^[A-Za-z\s]+$/.test(trimmedState)
  ) {
    const err = new Error(
      "State must be between 2 and 30 characters and contain letters only",
    );
    err.statusCode = 400;
    throw err;
  }

  if (!/^[1-9][0-9]{5}$/.test(trimmedPin)) {
    const err = new Error("Please enter a valid 6-digit postal pincode");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  const address = user.addresses.id(addressId);
  if (!address) {
    const err = new Error("Address not found");
    err.statusCode = 404;
    throw err;
  }

  if (isDefault) {
    user.addresses.forEach((addr) => (addr.isDefault = false));
  }

  address.fullName = trimmedName;
  address.phone = trimmedPhone;
  address.streetAddress = trimmedStreet;
  address.city = trimmedCity;
  address.state = trimmedState;
  address.pincode = trimmedPin;
  if (isDefault !== undefined) address.isDefault = isDefault;

  await user.save();
  return user.addresses;
};

//delete address
export const deleteAddressService = async (userId, addressId) => {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  user.addresses = user.addresses.filter(
    (addr) => addr._id.toString() !== addressId,
  );
  await user.save();
  return user.addresses;
};

// upload profile photo to AWS S3 bucket
export const uploadProfileImageService = async (userId, file) => {
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  // Generate unique file name in S3
  const fileExt = file.originalname
    ? file.originalname.split(".").pop()
    : "jpg";
  const fileName = `profiles/${user._id}-${Date.now()}.${fileExt}`;

  const uploadParams = {
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: fileName,
    Body: file.buffer,
    ContentType: file.mimetype || "image/jpeg",
  };

  // Upload directly to S3
  await s3Client.send(new PutObjectCommand(uploadParams));

  // Generate public S3 Image URL
  const s3Url = `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;

  user.profileImage = stripS3Query(s3Url);
  await user.save();

  const signedProfileImage = await getSignedS3Url(user.profileImage);

  return {
    profileImage: signedProfileImage,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      profileImage: signedProfileImage,
    },
  };
};
