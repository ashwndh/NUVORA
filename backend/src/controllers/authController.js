import { generateToken } from "../utils/generateToken.js";
import { getSignedS3Url } from "../utils/s3Helper.js";
import {
  sendSignupOtpService,
  verifySignupOtpService,
  resendOtpService,
  loginUserService,
  forgotPasswordSendOtpService,
  forgotPasswordVerifyOtpService,
  forgotPasswordResetService,
  googleAuthService,
  refreshAccessTokenService,
} from "../services/authService.js";

// send OTP for signup
export const sendSignupOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    const result = await sendSignupOtpService(email);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// verify OTP & complete registration
export const verifySignupOtp = async (req, res, next) => {
  try {
    const user = await verifySignupOtpService(req.body);

    // Set cookie
    generateToken(res, user._id, "user_jwt");

    res.status(201).json({
      success: true,
      message: "Registration successful",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        hasPassword: Boolean(user.password),
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// resend OTP
export const resendOtp = async (req, res, next) => {
  try {
    const { email, type = "signup" } = req.body;
    const result = await resendOtpService({ email, type });
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// user/Admin Login
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await loginUserService({ email, password });

    const cookieName = user.role === "admin" ? "admin_jwt" : "user_jwt";
    generateToken(res, user._id, cookieName);

    res.status(200).json({
      success: true,
      message: "Login successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage
          ? await getSignedS3Url(user.profileImage)
          : "",
        hasPassword: Boolean(user.password),
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// logout
export const logoutUser = async (req, res) => {
  res.cookie("user_jwt", "", { httpOnly: true, expires: new Date(0) });
  res.cookie("jwt", "", { httpOnly: true, expires: new Date(0) });

  res.status(200).json({
    success: true,
    message: "Successfully logged out",
  });
};

// forgot Password - Send OTP
export const forgotPasswordSendOtp = async (req, res, next) => {
  try {
    const { email } = req.body;
    const result = await forgotPasswordSendOtpService(email);
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// forgot Password - Verify OTP
export const forgotPasswordVerifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    const result = await forgotPasswordVerifyOtpService({ email, otp });
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// forgot Password - Reset Password
export const forgotPasswordReset = async (req, res, next) => {
  try {
    const { email, otp, newPassword } = req.body;
    const result = await forgotPasswordResetService({
      email,
      otp,
      newPassword,
    });
    res.status(200).json({ success: true, message: result.message });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// google Single Sign-On
export const googleAuth = async (req, res, next) => {
  try {
    const user = await googleAuthService(req.body);

    const cookieName = user.role === "admin" ? "admin_jwt" : "user_jwt";
    generateToken(res, user._id, cookieName);

    res.status(200).json({
      success: true,
      message: "Signed in with Google successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
        profileImage: user.profileImage,
        hasPassword: Boolean(user.password),
      },
    });
  } catch (error) {
    if (error.statusCode) res.status(error.statusCode);
    next(error);
  }
};

// refresh Access Token
export const refreshAccessToken = async (req, res) => {
  try {
    const refreshToken = req.cookies.refreshToken;
    const newAccessToken = await refreshAccessTokenService(refreshToken);

    res.status(200).json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error) {
    res.status(error.statusCode || 403).json({ message: error.message });
  }
};
