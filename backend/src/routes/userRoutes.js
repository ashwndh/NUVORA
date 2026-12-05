import express from 'express'
import {
     getUserProfile,
  updateUserProfile,
  changePassword,
  sendEmailChangeOtp,
  verifyEmailChangeOtp,
  addAddress,
  updateAddress,
  deleteAddress,
  uploadProfileImage,
  sendCurrentEmailOtp,
  verifyCurrentEmailOtp, 
} from "../controllers/userController.js"
import {protect} from "../middlewares/authMiddleware.js"
import { upload } from '../middlewares/uploadMiddleware.js';
import { getUserReferrals } from '../controllers/referralController.js';

const router=express.Router();

//all routes are safe by the protect
router.use(protect);

//profile Routes
router.route('/profile')
.get(getUserProfile)
.put(updateUserProfile);

// Upload profile image to Cloudinary
router.post('/upload-image', upload.single('image'), uploadProfileImage);

//change password
router.put('/change-password',changePassword);

// change email with 2-step verification
router.post('/change-email/current/send-otp', sendCurrentEmailOtp);
router.post('/change-email/current/verify', verifyCurrentEmailOtp);
router.post('/change-email/send-otp', sendEmailChangeOtp);
router.put('/change-email/verify', verifyEmailChangeOtp);

//address management
router.post('/address',addAddress);
router.route('/address/:addressId')
.put(updateAddress)
.delete(deleteAddress);

// referrals tracking & history
router.get('/referrals', getUserReferrals);

export default router;