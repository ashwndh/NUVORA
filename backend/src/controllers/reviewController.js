import Review from '../models/reviewModel.js';
import Order from '../models/orderModel.js';

// POST /api/reviews — Submit a review
export const submitReview = async (req, res, next) => {
  try {
    const { productId, orderId, variantColor, rating, title, comment } = req.body;
    const userId = req.user._id;

    // Verify the order belongs to this user and is Delivered
    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    if (order.orderStatus !== 'Delivered') {
      return res.status(400).json({ success: false, message: 'You can only review delivered orders' });
    }

    // Check product was actually in this order
    const inOrder = order.items.some((i) => i.product?.toString() === productId);
    if (!inOrder) {
      return res.status(400).json({ success: false, message: 'Product not found in this order' });
    }

    // Upsert — update if already reviewed
    const review = await Review.findOneAndUpdate(
      { product: productId, user: userId, order: orderId },
      { variantColor, rating, title, comment },
      { upsert: true, new: true, runValidators: true }
    );

    res.status(201).json({ success: true, message: 'Review submitted', review });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this product' });
    }
    next(error);
  }
};

// GET /api/reviews/:productId — Get all reviews for a product
export const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('user', 'name')
      .sort({ createdAt: -1 });

    const avgRating =
      reviews.length > 0
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        : 0;

    res.json({ success: true, reviews, avgRating: parseFloat(avgRating), total: reviews.length });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews/check?productId=&orderId= — Check if user already reviewed
export const checkUserReview = async (req, res, next) => {
  try {
    const { productId, orderId } = req.query;
    const existing = await Review.findOne({
      product: productId,
      user: req.user._id,
      order: orderId,
    });
    res.json({ success: true, reviewed: !!existing, review: existing });
  } catch (error) {
    next(error);
  }
};