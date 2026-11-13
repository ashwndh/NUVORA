import express from 'express';
import { getAllUsers, toggleBlockUser } from '../controllers/adminController.js';
import { adminProtect } from '../middlewares/authMiddleware.js';

const router = express.Router();

// 1. Admin Logout endpoint
router.post('/logout', (req, res) => {
  res.cookie('admin_jwt', '', { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ success: true, message: 'Admin logged out' });
});

// All admin routes below are protected by adminProtect (reads admin_jwt)
router.use(adminProtect);

// 2. Admin Session Verification endpoint (used on page refresh)
router.get('/check-auth', (req, res) => {
  res.status(200).json({
    success: true,
    user: {
      _id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
    },
  });
});

// 3. User Management
router.get('/users', getAllUsers);
router.patch('/users/:id/block', toggleBlockUser);

export default router;