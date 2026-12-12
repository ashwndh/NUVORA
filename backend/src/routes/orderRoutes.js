import express from "express";
import {
  placeOrder,
  getMyOrders,
  getMyOrderById,
  cancelOrder,
  requestReturn,
} from "../controllers/orderController.js";
import { protect } from "../middlewares/authMiddleware.js";

const router = express.Router();

// All user order routes require authentication
router.use(protect);

router.post("/", placeOrder);
router.get("/my-orders", getMyOrders);
router.get("/:id", getMyOrderById);
router.patch("/:id/cancel", cancelOrder);
router.patch("/:id/return", requestReturn);

export default router;
