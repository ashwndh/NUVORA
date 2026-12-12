import express from "express";
import {
  createRazorpayOrder,
  verifyRazorpayPayment,
  recordFailedPayment,
  checkRetryOrderStock,
  verifyRetryPayment,
  completeRetryOtherMethod,
} from "../controllers/paymentController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.use(protect);
router.post("/create-order", createRazorpayOrder);
router.post("/verify", verifyRazorpayPayment);
router.post("/failed", recordFailedPayment);
router.get("/retry-check/:orderId", checkRetryOrderStock);
router.post("/retry-verify", verifyRetryPayment);
router.post("/retry-complete", completeRetryOtherMethod);

export default router;
