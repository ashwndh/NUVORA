import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
    },
    variantColor: { type: String, default: "" }, // which color/variant was purchased
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 100 },
    comment: { type: String, trim: true, maxlength: 1000 },
    images: [{ type: String }], // S3 URLs — max 3
  },
  { timestamps: true },
);

// One review per user per order per product variant
reviewSchema.index(
  { product: 1, user: 1, order: 1, variantColor: 1 },
  { unique: true },
);
const Review = mongoose.model("Review", reviewSchema);
export default Review;
