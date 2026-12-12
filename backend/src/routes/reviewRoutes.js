import express from "express";
import {
  submitReview,
  getProductReviews,
  checkUserReview,
} from "../controllers/reviewController.js";
import { protect } from "../middlewares/authMiddleware.js";
import { upload } from "../middlewares/uploadMiddleware.js";

const router = express.Router();

router.post("/", protect, upload.array("reviewImages", 3), submitReview);
router.get("/check", protect, checkUserReview);
router.get("/:productId", getProductReviews);

export default router;
