import express from 'express';
import { getAllUsers, toggleBlockUser } from '../controllers/adminController.js';
import { adminProtect } from '../middlewares/authMiddleware.js';
import {
  createCategory,
  getAllCategories,
  getCategoryById,
  updateCategory,
  toggleCategoryStatus,
} from '../controllers/categoryController.js';
import {
  uploadProductImages,
  createProduct,
  getAllProductsAdmin,
  getProductById,
  updateProduct,
  toggleProductStatus,
  updateProductStock,
} from '../controllers/productController.js';
import { upload } from '../middlewares/uploadMiddleware.js';
import {
  createBrand,
  getAllBrands,
  getBrandById,
  updateBrand,
  toggleBrandStatus,
} from '../controllers/brandController.js';
import {
  getAllOrdersAdmin,
  getOrderByIdAdmin,
  updateOrderStatusAdmin,
  cancelOrderItemAdmin,
} from '../controllers/orderController.js';
import { getAllReviewsAdmin } from '../controllers/reviewController.js';
import {
  getAdminReferrals,
  getReferralSettings,
  updateReferralSettings,
} from '../controllers/referralController.js';
import {
  getAdminGeneralSettings,
  updateAdminGeneralSettings,
  requestAdminEmailChange,
  verifyAdminEmailChange,
} from '../controllers/settingsController.js';
import {
  createCoupon,
  getAllCouponsAdmin,
  toggleCouponStatus,
  deleteCoupon,
} from '../controllers/couponController.js';
import {
  createOffer,
  getAllOffersAdmin,
  toggleOfferStatus,
   deleteOffer,
} from '../controllers/offerController.js';
import { getSalesReport, getDashboardAnalytics } from '../controllers/reportController.js';
const router = express.Router();

// admin Logout endpoint
router.post('/logout', (req, res) => {
  res.cookie('admin_jwt', '', { httpOnly: true, expires: new Date(0) });
  res.status(200).json({ success: true, message: 'Admin logged out' });
});

// all admin routes below are protected by adminProtect 
router.use(adminProtect);

//  Admin Session Verification endpoint 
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

// user Management
router.get('/users', getAllUsers);
router.patch('/users/:id/block', toggleBlockUser);

// Category Management
router.post('/categories', createCategory);
router.get('/categories', getAllCategories);
router.get('/categories/:id', getCategoryById);
router.put('/categories/:id', updateCategory);
router.patch('/categories/:id/toggle-status', toggleCategoryStatus);

// Product Management
router.post('/products/upload-images', upload.array('images', 10), uploadProductImages);
router.post('/products', createProduct);
router.get('/products', getAllProductsAdmin);
router.get('/products/:id', getProductById);
router.put('/products/:id', updateProduct);
router.patch('/products/:id/toggle-status', toggleProductStatus);
router.patch('/products/:id/stock', updateProductStock);

// Brand Management
router.post('/brands', createBrand);
router.get('/brands', getAllBrands);
router.get('/brands/:id', getBrandById);
router.put('/brands/:id', updateBrand);
router.patch('/brands/:id/toggle-status', toggleBrandStatus);

// Order Management
router.get('/orders', getAllOrdersAdmin);
router.get('/orders/:id', getOrderByIdAdmin);
router.patch('/orders/:id/status', updateOrderStatusAdmin);
router.patch('/orders/:id/items/:itemId/cancel', cancelOrderItemAdmin);

// Review Management (Read-only)
router.get('/reviews', getAllReviewsAdmin);

// Coupon Management
router.get('/coupons', getAllCouponsAdmin);
router.post('/coupons', createCoupon);
router.patch('/coupons/:id/toggle', toggleCouponStatus);
router.delete('/coupons/:id', deleteCoupon);

// Offer Management
router.get('/offers', getAllOffersAdmin);
router.post('/offers', createOffer);
router.patch('/offers/:id/toggle', toggleOfferStatus);
router.delete('/offers/:id', deleteOffer);

// Sales Reports & Dashboard Analytics
router.get('/sales-report', getSalesReport);
router.get('/dashboard', getDashboardAnalytics);

// Referrals & Settings
router.get('/referrals', getAdminReferrals);
router.get('/referral-settings', getReferralSettings);
router.put('/referral-settings', updateReferralSettings);

// General Settings & Admin Email Approval
router.get('/settings', getAdminGeneralSettings);
router.put('/settings', updateAdminGeneralSettings);
router.post('/settings/request-email-change', requestAdminEmailChange);
router.post('/settings/verify-email-change', verifyAdminEmailChange);

export default router;