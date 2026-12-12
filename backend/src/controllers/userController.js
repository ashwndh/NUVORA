import {
  getUserProfileService,
  updateUserProfileService,
  changePasswordService,
  sendCurrentEmailOtpService,
  verifyCurrentEmailOtpService,
  sendEmailChangeOtpService,
  verifyEmailChangeOtpService,
  addAddressService,
  updateAddressService,
  deleteAddressService,
  uploadProfileImageService,
} from "../services/userService.js";

// get Profile Details
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await getUserProfileService(req.user._id);
    res.status(200).json({ success: true, user });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// update Profile
export const updateUserProfile = async (req, res, next) => {
  try {
    const updatedUser = await updateUserProfileService(req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        profileImage: updatedUser.profileImage,
        role: updatedUser.role,
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// change Password
export const changePassword = async (req, res, next) => {
  try {
    const result = await changePasswordService(req.user._id, req.body);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// send OTP to Current Email
export const sendCurrentEmailOtp = async (req, res, next) => {
  try {
    const result = await sendCurrentEmailOtpService(req.user._id);
    res.status(200).json({
      success: true,
      message: `OTP sent to your current email (${result.email})`,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// verify Current Email OTP
export const verifyCurrentEmailOtp = async (req, res, next) => {
  try {
    const result = await verifyCurrentEmailOtpService(
      req.user._id,
      req.body.otp,
    );
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// send OTP to New Email
export const sendEmailChangeOtp = async (req, res, next) => {
  try {
    const result = await sendEmailChangeOtpService(
      req.user._id,
      req.body.newEmail,
    );
    res.status(200).json({
      success: true,
      message: `OTP sent to your new email (${result.newEmail})`,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// verify New Email OTP
export const verifyEmailChangeOtp = async (req, res, next) => {
  try {
    const result = await verifyEmailChangeOtpService(req.user._id, req.body);
    res.status(200).json({
      success: true,
      message: "Email updated successfully",
      email: result.email,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// add Address
export const addAddress = async (req, res, next) => {
  try {
    const addresses = await addAddressService(req.user._id, req.body);
    res.status(201).json({
      success: true,
      message: "Address added successfully",
      addresses,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// update Address
export const updateAddress = async (req, res, next) => {
  try {
    const addresses = await updateAddressService(
      req.user._id,
      req.params.addressId,
      req.body,
    );
    res.status(200).json({
      success: true,
      message: "Address updated successfully",
      addresses,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// delete Address
export const deleteAddress = async (req, res, next) => {
  try {
    const addresses = await deleteAddressService(
      req.user._id,
      req.params.addressId,
    );
    res.status(200).json({
      success: true,
      message: "Delete the address successfully",
      addresses,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// upload Profile Photo
export const uploadProfileImage = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error("Please select an image file to upload");
    }

    const result = await uploadProfileImageService(req.user._id, req.file);
    res.status(200).json({
      success: true,
      message: "Profile image uploaded successfully",
      profileImage: result.profileImage,
      user: result.user,
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};
