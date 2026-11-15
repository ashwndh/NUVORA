import express from 'express'
import {
    sendSignupOtp,
    verifySignupOtp,
    resendOtp,
    loginUser,
    logoutUser,
    forgotPasswordSendOtp,
    forgotPasswordReset,
    forgotPasswordVerifyOtp,
    googleAuth,
    refreshAccessToken,
} from '../controllers/authController.js'

const router = express.Router();

//signup & otp Routes
router.post('/send-otp',sendSignupOtp);
router.post('/verify-otp',verifySignupOtp);
router.post('/resend-otp',resendOtp);


//login & logout
router.post('/login',loginUser);
router.post('/logout',logoutUser);
// Google SSO
router.post('/google', googleAuth);

//forgot password routes
router.post('/forgot-password/send-otp',forgotPasswordSendOtp);
router.post('/forgot-password/verify-reset',forgotPasswordReset);
router.post('/forgot-password/verify-otp', forgotPasswordVerifyOtp); 
//refresh token
router.post('/refresh-token', refreshAccessToken);
export default router;