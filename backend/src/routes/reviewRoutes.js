import express from 'express';
import { submitReview, getProductReviews, checkUserReview } from '../controllers/reviewController.js';
import { protect } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/', protect, submitReview);
router.get('/check', protect, checkUserReview);
router.get('/:productId', getProductReviews);

export default router;