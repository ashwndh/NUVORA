import crypto from "crypto";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import OTP from "../models/otpModel.js";
import { sendOtpEmail } from "./emailService.js";
import { generateAccessToken } from "../utils/generateToken.js";
import { isValidIndianPhone } from "../utils/phoneValidator.js";

// 6-digit OTP generator
const generateOtpNumber = () => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  console.log("Generated OTP:", otp);
  return otp;
};

// send signup OTP
export const sendSignupOtpService = async (email) => {
  if (!email) {
    const err = new Error("Email required");
    err.statusCode = 400;
    throw err;
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    const err = new Error("Email already exists");
    err.statusCode = 400;
    throw err;
  }

  const otp = generateOtpNumber();
  console.log(` SIGNUP OTP FOR ${email}: ${otp}`);

  await OTP.deleteMany({ email, type: "signup" });
  await OTP.create({ email, otp, type: "signup" });

  await sendOtpEmail(email, otp, "Signup Verification");
  return { message: "OTP sent successfully (expires in 5 minutes)" };
};

// verify signup OTP and create Account
export const verifySignupOtpService = async ({
  name,
  email,
  phone,
  password,
  otp,
  referralCode = "",
}) => {
  if (!name?.trim() || !email?.trim() || !password || !otp?.trim()) {
    const err = new Error(
      "Please fill in all required fields (no empty spaces allowed)",
    );
    err.statusCode = 400;
    throw err;
  }

  if (
    name.trim().length < 3 ||
    name.trim().length > 50 ||
    !/^[A-Za-z\s]+$/.test(name.trim())
  ) {
    const err = new Error(
      "Name must be between 3 and 50 letters with no numbers or symbols",
    );
    err.statusCode = 400;
    throw err;
  }

  if (phone && !isValidIndianPhone(phone)) {
    const err = new Error("Please enter a valid Indian 10-digit mobile number");
    err.statusCode = 400;
    throw err;
  }

  if (email.trim().length > 64) {
    const err = new Error("Email cannot exceed 64 characters");
    err.statusCode = 400;
    throw err;
  }

  if (password !== password.trim()) {
    const err = new Error("Password cannot start or end with spaces");
    err.statusCode = 400;
    throw err;
  }

  if (password.replace(/\s/g, "").length < 6) {
    const err = new Error(
      "Password must contain at least 6 characters (excluding spaces)",
    );
    err.statusCode = 400;
    throw err;
  }

  if (password.length > 32) {
    const err = new Error("Password cannot exceed 32 characters");
    err.statusCode = 400;
    throw err;
  }

  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{6,}$/;
  if (!passwordRegex.test(password)) {
    const err = new Error(
      "Password must be at least 6 characters and contain uppercase, lowercase, number, and a special character",
    );
    err.statusCode = 400;
    throw err;
  }

  const otpRecord = await OTP.findOne({ email, otp, type: "signup" });
  if (!otpRecord) {
    const err = new Error("Invalid or expired OTP");
    err.statusCode = 400;
    throw err;
  }

  let referrer = null;
  if (referralCode && referralCode.trim()) {
    referrer = await User.findOne({
      referralCode: referralCode.trim().toUpperCase(),
    });
    if (!referrer) {
      const err = new Error("Invalid referral code");
      err.statusCode = 400;
      throw err;
    }
  }

  const newReferralCode = `NUV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

  const user = await User.create({
    name: name.trim(),
    email: email.trim(),
    phone: phone ? phone.trim() : "",
    password,
    isVerified: true,
    referralCode: newReferralCode,
    referredBy: referrer ? referrer._id : null,
  });

  await OTP.deleteOne({ _id: otpRecord._id });
  return user;
};

// resend OTP
export const resendOtpService = async ({ email, type = "signup" }) => {
  if (!email) {
    const err = new Error("Email required");
    err.statusCode = 400;
    throw err;
  }

  const otp = generateOtpNumber();
  await OTP.deleteMany({ email, type });
  await OTP.create({ email, otp, type });

  await sendOtpEmail(email, otp, `${type} Resend`);
  return { message: "New OTP sent to email" };
};

// user / Admin Login Verification
export const loginUserService = async ({ email, password }) => {
  if (!email || !password) {
    const err = new Error("Email and password required");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findOne({ email });
  if (!user) {
    const err = new Error("Invalid email or password");
    err.statusCode = 401;
    throw err;
  }

  if (!user.password) {
    const err = new Error(
      "This account was created with Google. Please use Continue with Google.",
    );
    err.statusCode = 400;
    throw err;
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    const err = new Error("Invalid email or password");
    err.statusCode = 401;
    throw err;
  }

  if (user.isBlocked) {
    const err = new Error("You are blocked by admin");
    err.statusCode = 403;
    throw err;
  }

  return user;
};

// forgot Password - Send OTP
export const forgotPasswordSendOtpService = async (email) => {
  if (!email) {
    const err = new Error("Email is required");
    err.statusCode = 400;
    throw err;
  }

  const cleanEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: cleanEmail });

  if (!user) {
    const err = new Error("No account found with this email address");
    err.statusCode = 404;
    throw err;
  }

  if (!user.password) {
    const err = new Error(
      "This account was created with Google and does not have a password.",
    );
    err.statusCode = 400;
    throw err;
  }

  const otp = generateOtpNumber();
  await OTP.deleteMany({ email: cleanEmail, type: "forgot_password" });
  await OTP.create({ email: cleanEmail, otp, type: "forgot_password" });

  await sendOtpEmail(cleanEmail, otp, "Password Reset");
  return { message: "Recovery OTP sent to your email" };
};

//forgot Password - Verify OTP
export const forgotPasswordVerifyOtpService = async ({ email, otp }) => {
  if (!email || !otp) {
    const err = new Error("Please enter the OTP");
    err.statusCode = 400;
    throw err;
  }

  const otpRecord = await OTP.findOne({ email, otp, type: "forgot_password" });
  if (!otpRecord) {
    const err = new Error("Invalid or expired OTP");
    err.statusCode = 400;
    throw err;
  }

  return { message: "OTP verified successfully" };
};

// forgot Password - reset password
export const forgotPasswordResetService = async ({
  email,
  otp,
  newPassword,
}) => {
  if (!email || !otp || !newPassword) {
    const err = new Error("Enter all fields");
    err.statusCode = 400;
    throw err;
  }

  const otpRecord = await OTP.findOne({ email, otp, type: "forgot_password" });
  if (!otpRecord) {
    const err = new Error("Invalid OTP");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findOne({ email });
  if (!user) {
    const err = new Error("User not found");
    err.statusCode = 404;
    throw err;
  }

  if (newPassword !== newPassword.trim()) {
    const err = new Error("Password cannot start or end with spaces");
    err.statusCode = 400;
    throw err;
  }

  if (newPassword.replace(/\s/g, "").length < 6 || newPassword.length > 32) {
    const err = new Error(
      "Password must have at least 6 non-space characters and max 32 characters",
    );
    err.statusCode = 400;
    throw err;
  }

  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{6,}$/;
  if (!passwordRegex.test(newPassword)) {
    const err = new Error(
      "Password must contain uppercase, lowercase, number, and a special character",
    );
    err.statusCode = 400;
    throw err;
  }

  if (user.password) {
    const isSamePassword = await user.matchPassword(newPassword);
    if (isSamePassword) {
      const err = new Error(
        "New password cannot be the same as current password",
      );
      err.statusCode = 400;
      throw err;
    }
  }

  user.password = newPassword;
  await user.save();
  await OTP.deleteOne({ _id: otpRecord._id });

  return { message: "Password successfully changed" };
};

// google single sign-on
export const googleAuthService = async ({
  name,
  email,
  googleId,
  profileImage,
}) => {
  if (!email) {
    const err = new Error("Google email is required");
    err.statusCode = 400;
    throw err;
  }

  let user = await User.findOne({ $or: [{ email }, { googleId }] });

  if (user) {
    if (user.isBlocked) {
      const err = new Error("Your account has been blocked by admin");
      err.statusCode = 403;
      throw err;
    }

    if (!user.googleId) {
      user.googleId = googleId;
      if (!user.profileImage && profileImage) user.profileImage = profileImage;
      await user.save();
    }
  } else {
    user = await User.create({
      name: name || email.split("@")[0],
      email,
      googleId,
      profileImage: profileImage || "",
      isVerified: true,
    });
  }

  return user;
};

// refresh access token
export const refreshAccessTokenService = async (refreshToken) => {
  if (!refreshToken) {
    const err = new Error("No refresh token provided");
    err.statusCode = 401;
    throw err;
  }

  const decoded = jwt.verify(
    refreshToken,
    process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET,
  );

  const user = await User.findById(decoded.userId);
  if (!user || user.isBlocked) {
    const err = new Error("User not authorized");
    err.statusCode = 403;
    throw err;
  }

  const newAccessToken = generateAccessToken(user._id);
  return newAccessToken;
};
