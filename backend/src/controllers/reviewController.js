import Review from "../models/reviewModel.js";
import Order from "../models/orderModel.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import s3Client from "../config/s3.js";
import { getSignedS3Urls, stripS3Query } from "../utils/s3Helper.js";

// POST /api/reviews — Submit a review
export const submitReview = async (req, res, next) => {
  try {
    const { productId, orderId, variantColor, rating, title, comment } =
      req.body;
    const userId = req.user._id;

    // Verify the order belongs to this user and is Delivered
    const order = await Order.findOne({ _id: orderId, user: userId });
    if (!order)
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    if (order.orderStatus !== "Delivered") {
      return res
        .status(400)
        .json({
          success: false,
          message: "You can only review delivered orders",
        });
    }

    // Check product was actually in this order
    const inOrder = order.items.some(
      (i) => i.product?.toString() === productId,
    );
    if (!inOrder) {
      return res
        .status(400)
        .json({ success: false, message: "Product not found in this order" });
    }

    // Upload review images to S3 (max 3)
    let imageUrls = [];
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.slice(0, 3).map(async (file) => {
        const ext = file.originalname?.split(".").pop() || "jpg";
        const key = `reviews/${Date.now()}-${Math.round(Math.random() * 1e9)}.${ext}`;
        await s3Client.send(
          new PutObjectCommand({
            Bucket: process.env.AWS_BUCKET_NAME,
            Key: key,
            Body: file.buffer,
            ContentType: file.mimetype || "image/jpeg",
          }),
        );
        return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
      });
      imageUrls = await Promise.all(uploadPromises);
    }
    const keptImages = (
      req.body.existingImages
        ? Array.isArray(req.body.existingImages)
          ? req.body.existingImages
          : [req.body.existingImages]
        : []
    ).map(stripS3Query);

    // Upsert — update if already reviewed
    const review = await Review.findOneAndUpdate(
      {
        product: productId,
        user: userId,
        order: orderId,
        variantColor: variantColor || "",
      },
      {
        variantColor: variantColor || "",
        rating,
        title,
        comment,
        images: [...keptImages, ...imageUrls],
      },
      { upsert: true, new: true, runValidators: true },
    );

    res
      .status(201)
      .json({ success: true, message: "Review submitted", review });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({
          success: false,
          message: "You have already reviewed this product",
        });
    }
    next(error);
  }
};

// GET /api/reviews/:productId — Get all reviews for a product
export const getProductReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    const avgRating =
      reviews.length > 0
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(
            1,
          )
        : 0;

    const signedReviews = await Promise.all(
      reviews.map(async (r) => {
        const obj = r.toObject();
        if (Array.isArray(obj.images) && obj.images.length > 0) {
          obj.images = await getSignedS3Urls(obj.images);
        }
        return obj;
      }),
    );

    res.json({
      success: true,
      reviews: signedReviews,
      avgRating: parseFloat(avgRating),
      total: reviews.length,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews/check?productId=&orderId= — Check if user already reviewed
export const checkUserReview = async (req, res, next) => {
  try {
    const { productId, orderId, variantColor = "" } = req.query;
    const existing = await Review.findOne({
      product: productId,
      user: req.user._id,
      order: orderId,
      variantColor,
    });
    res.json({ success: true, reviewed: !!existing, review: existing });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/reviews — Admin: View all reviews (Read-only)
export const getAllReviewsAdmin = async (req, res, next) => {
  try {
    const { search = "", rating = "all", page = 1, limit = 10 } = req.query;

    const query = {};
    if (rating !== "all" && !isNaN(Number(rating))) {
      query.rating = Number(rating);
    }

    const allReviews = await Review.find(query)
      .populate("product", "name brand images variants")
      .populate("user", "name email")
      .populate("order", "orderId")
      .sort({ createdAt: -1 });

    const term = search.trim().toLowerCase();
    const filtered = term
      ? allReviews.filter(
          (r) =>
            r.product?.name?.toLowerCase().includes(term) ||
            r.user?.name?.toLowerCase().includes(term) ||
            r.title?.toLowerCase().includes(term) ||
            r.comment?.toLowerCase().includes(term) ||
            r.variantColor?.toLowerCase().includes(term) ||
            r.order?.orderId?.toLowerCase().includes(term),
        )
      : allReviews;

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const perPage = Math.max(1, parseInt(limit, 10) || 10);
    const total = filtered.length;
    const totalPages = Math.ceil(total / perPage) || 1;
    const paginated = await Promise.all(
      filtered
        .slice((currentPage - 1) * perPage, currentPage * perPage)
        .map(async (r) => {
          const obj = r.toObject();
          if (Array.isArray(obj.images) && obj.images.length > 0) {
            obj.images = await getSignedS3Urls(obj.images);
          }
          if (obj.product) {
            if (
              Array.isArray(obj.product.images) &&
              obj.product.images.length > 0
            ) {
              obj.product.images = await getSignedS3Urls(obj.product.images);
            }
            if (Array.isArray(obj.product.variants)) {
              obj.product.variants = await Promise.all(
                obj.product.variants.map(async (v) => ({
                  ...v,
                  images:
                    Array.isArray(v.images) && v.images.length > 0
                      ? await getSignedS3Urls(v.images)
                      : v.images,
                })),
              );
            }
          }
          return obj;
        }),
    );

    res.json({
      success: true,
      reviews: paginated,
      total,
      page: currentPage,
      totalPages,
    });
  } catch (error) {
    next(error);
  }
};
