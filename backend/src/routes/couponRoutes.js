import express from "express";
import {
  getAvailableCoupons,
  validateCoupon,
} from "../controllers/couponController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.get("/", getAvailableCoupons);
router.post("/apply", validateCoupon);

export default router;
