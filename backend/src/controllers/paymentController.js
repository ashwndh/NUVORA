import Razorpay from "razorpay";
import crypto from "crypto";
import Order from "../models/orderModel.js";
import User from "../models/userModel.js";
import Product from "../models/productModel.js";
import GeneralSettings from "../models/generalSettingsModel.js";
import Coupon from "../models/couponModel.js";
import {
  placeOrderService,
  createFailedRazorpayOrderService,
} from "../services/orderService.js";

const getRazorpayInstance = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw Object.assign(new Error("Razorpay keys are not configured in .env"), {
      statusCode: 500,
    });
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
};

// POST /api/payments/create-order
export const createRazorpayOrder = async (req, res, next) => {
  try {
    const { amount } = req.body;
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid payment amount" });
    }
    if (numAmount > 500000) {
      return res.status(400).json({
        success: false,
        message: "Only ₹5,00,000 per order is allowed.",
      });
    }

    const razorpay = getRazorpayInstance();
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(numAmount * 100),
      currency: "INR",
      receipt: `nuv_${Date.now()}`,
    });

    res.status(200).json({
      success: true,
      order: rzpOrder,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    const msg =
      error?.error?.description ||
      error?.message ||
      "Razorpay order creation failed";
    next(
      Object.assign(new Error(msg), { statusCode: error?.statusCode || 400 }),
    );
  }
};

// POST /api/payments/verify
export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      addressId,
      couponCode,
      cartItemIds,
      useWallet,
    } = req.body;

    const sign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign)
      .digest("hex");

    if (expectedSign !== razorpay_signature) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Payment signature verification failed",
        });
    }

    const order = await placeOrderService(
      req.user._id,
      addressId,
      "RAZORPAY",
      couponCode || "",
      cartItemIds || null,
      { razorpay_order_id, razorpay_payment_id },
      Boolean(useWallet),
    );

    res.status(201).json({
      success: true,
      message: "Payment verified and order placed successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/payments/failed
export const recordFailedPayment = async (req, res, next) => {
  try {
    const { addressId, couponCode, cartItemIds, errorReason } = req.body;
    const order = await createFailedRazorpayOrderService(
      req.user._id,
      addressId,
      couponCode || "",
      cartItemIds || null,
      errorReason || "Payment failed or cancelled",
    );
    res.status(201).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// GET /api/payments/retry-check/:orderId
export const checkRetryOrderStock = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.orderId,
      user: req.user._id,
    }).lean();
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }
    if (
      order.orderStatus !== "Payment Failed" &&
      order.paymentStatus !== "Failed"
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "This order does not need payment retry",
        });
    }

    const generalSettings = (await GeneralSettings.findOne().lean()) || {
      deliveryCharge: 150,
      freeShippingThreshold: 2999,
    };

    const itemsWithStock = [];
    let allInStock = true;

    for (const item of order.items) {
      const prod = await Product.findById(item.product)
        .populate("category", "isDeleted")
        .lean();
      let availableStock = 0;
      let isAvailable = false;

      if (
        prod &&
        !prod.isDeleted &&
        !(prod.category && prod.category.isDeleted)
      ) {
        if (item.color && prod.variants?.length > 0) {
          const variant = prod.variants.find((v) => v.color === item.color);
          availableStock = variant ? variant.stock : 0;
        } else if (prod.variants?.length > 0) {
          availableStock = prod.variants[0].stock;
        } else {
          availableStock = prod.stock || 0;
        }
        isAvailable = availableStock >= item.quantity;
      }

      if (!isAvailable) allInStock = false;

      itemsWithStock.push({
        ...item,
        availableStock,
        inStock: isAvailable,
      });
    }

    const [userDoc, couponDoc] = await Promise.all([
      User.findById(req.user._id).select("walletBalance").lean(),
      order.couponCode
        ? Coupon.findOne({ code: order.couponCode, isActive: true })
            .select("code type value minOrder maxDiscount")
            .lean()
        : Promise.resolve(null),
    ]);

    res.status(200).json({
      success: true,
      allInStock,
      walletBalance: userDoc?.walletBalance || 0,
      orderId: order._id,
      orderNumber: order.orderId,
      couponCode: order.couponCode || "",
      couponDiscount: order.couponDiscount || 0,
      coupon: couponDoc,
      shippingConfig: {
        deliveryCharge: generalSettings.deliveryCharge ?? 150,
        freeShippingThreshold: generalSettings.freeShippingThreshold ?? 2999,
      },
      items: itemsWithStock,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/payments/retry-verify
export const verifyRetryPayment = async (req, res, next) => {
  try {
      const {
      orderId,
      selectedItemIds,
      useWallet,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    const sign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign)
      .digest("hex");

    if (expectedSign !== razorpay_signature) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Payment signature verification failed",
        });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const chosenSet = new Set((selectedItemIds || []).map(String));
    if (chosenSet.size === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Select at least one in-stock item" });
    }

    let subtotal = 0;
    let discount = 0;

    for (const item of order.items) {
      if (!chosenSet.has(item._id.toString())) {
        item.itemStatus = "Cancelled";
        item.cancelReason = "Out of stock or deselected during retry payment";
        continue;
      }

      const prod = await Product.findById(item.product);
      if (!prod || prod.isDeleted) {
        return res
          .status(400)
          .json({
            success: false,
            message: `${item.name} is no longer available`,
          });
      }

      if (item.color && prod.variants?.length > 0) {
        const variant = prod.variants.find((v) => v.color === item.color);
        if (!variant || variant.stock < item.quantity) {
          return res
            .status(400)
            .json({ success: false, message: `${item.name} is out of stock` });
        }
        variant.stock -= item.quantity;
      } else if (prod.variants?.length > 0) {
        if (prod.variants[0].stock < item.quantity) {
          return res
            .status(400)
            .json({ success: false, message: `${item.name} is out of stock` });
        }
        prod.variants[0].stock -= item.quantity;
      } else {
        if ((prod.stock || 0) < item.quantity) {
          return res
            .status(400)
            .json({ success: false, message: `${item.name} is out of stock` });
        }
        prod.stock -= item.quantity;
      }
      await prod.save();

      item.itemStatus = "Active";
      subtotal += item.price * item.quantity;
      if (item.regularPrice > item.price) {
        discount += (item.regularPrice - item.price) * item.quantity;
      }
    }

    const generalSettings = (await GeneralSettings.findOne().lean()) || {
      deliveryCharge: 150,
      freeShippingThreshold: 2999,
    };
    const tax = Math.round(subtotal * 0.18);
    const shippingCharge =
      subtotal > (generalSettings.freeShippingThreshold ?? 2999)
        ? 0
        : (generalSettings.deliveryCharge ?? 150);

    let couponDiscount = 0;
    if (order.couponCode) {
      const coupon = await Coupon.findOne({
        code: order.couponCode,
        isActive: true,
      });
      if (coupon && subtotal >= coupon.minOrder) {
        couponDiscount =
          coupon.type === "percentage"
            ? Math.min(
                Math.round((subtotal * coupon.value) / 100),
                coupon.maxDiscount || Infinity,
              )
            : Math.min(coupon.value, subtotal);
        coupon.usedCount += 1;
        coupon.usedBy.push(req.user._id);
        await coupon.save();
      } else {
        order.couponCode = "";
      }
    }

      const finalTotal = Math.max(
      0,
      subtotal + tax + shippingCharge - couponDiscount,
    );

    if (useWallet) {
      const userDoc = await User.findById(req.user._id);
      if (
        userDoc &&
        (userDoc.walletBalance || 0) > 0 &&
        userDoc.walletBalance < finalTotal
      ) {
        const walletUsed = userDoc.walletBalance;
        userDoc.walletBalance -= walletUsed;
        userDoc.walletTransactions.push({
          amount: walletUsed,
          type: "debit",
          description: `Partial wallet payment for Order #${order.orderId}`,
          orderId: order.orderId,
        });
        await userDoc.save();
        order.walletAmountUsed = walletUsed;
      }
    }

    order.paymentMethod = "RAZORPAY";
    order.subtotal = subtotal;
    order.discount = discount;
    order.tax = tax;
    order.shippingCharge = shippingCharge;
    order.couponDiscount = couponDiscount;
    order.totalAmount = finalTotal;
    order.paymentStatus = "Paid";
    order.orderStatus = "Pending";
    order.razorpayOrderId = razorpay_order_id;
    order.razorpayPaymentId = razorpay_payment_id;
    order.statusHistory.push({
      status: "Pending",
      note: "Payment completed via Razorpay retry",
    });

    await order.save();

    res.status(200).json({
      success: true,
      message: "Payment verified and order confirmed!",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/payments/retry-complete (COD or WALLET)
export const completeRetryOtherMethod = async (req, res, next) => {
  try {
    const { orderId, selectedItemIds, paymentMethod, useWallet } = req.body;
        if (!["COD", "WALLET"].includes(paymentMethod)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid payment method" });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id });
    if (!order) {
      return res
        .status(404)
        .json({ success: false, message: "Order not found" });
    }

    const chosenSet = new Set((selectedItemIds || []).map(String));
    if (chosenSet.size === 0) {
      return res
        .status(400)
        .json({ success: false, message: "Select at least one in-stock item" });
    }

    let subtotal = 0;
    let discount = 0;

    for (const item of order.items) {
      if (!chosenSet.has(item._id.toString())) {
        item.itemStatus = "Cancelled";
        item.cancelReason = "Out of stock or deselected during retry payment";
        continue;
      }

      const prod = await Product.findById(item.product);
      if (!prod || prod.isDeleted) {
        return res
          .status(400)
          .json({
            success: false,
            message: `${item.name} is no longer available`,
          });
      }

      if (item.color && prod.variants?.length > 0) {
        const variant = prod.variants.find((v) => v.color === item.color);
        if (!variant || variant.stock < item.quantity) {
          return res
            .status(400)
            .json({ success: false, message: `${item.name} is out of stock` });
        }
        variant.stock -= item.quantity;
      } else if (prod.variants?.length > 0) {
        if (prod.variants[0].stock < item.quantity) {
          return res
            .status(400)
            .json({ success: false, message: `${item.name} is out of stock` });
        }
        prod.variants[0].stock -= item.quantity;
      } else {
        if ((prod.stock || 0) < item.quantity) {
          return res
            .status(400)
            .json({ success: false, message: `${item.name} is out of stock` });
        }
        prod.stock -= item.quantity;
      }
      await prod.save();

      item.itemStatus = "Active";
      subtotal += item.price * item.quantity;
      if (item.regularPrice > item.price) {
        discount += (item.regularPrice - item.price) * item.quantity;
      }
    }

    const generalSettings = (await GeneralSettings.findOne().lean()) || {
      deliveryCharge: 150,
      freeShippingThreshold: 2999,
    };
    const tax = Math.round(subtotal * 0.18);
    const shippingCharge =
      subtotal > (generalSettings.freeShippingThreshold ?? 2999)
        ? 0
        : (generalSettings.deliveryCharge ?? 150);

    let couponDiscount = 0;
    if (order.couponCode) {
      const coupon = await Coupon.findOne({
        code: order.couponCode,
        isActive: true,
      });
      if (coupon && subtotal >= coupon.minOrder) {
        couponDiscount =
          coupon.type === "percentage"
            ? Math.min(
                Math.round((subtotal * coupon.value) / 100),
                coupon.maxDiscount || Infinity,
              )
            : Math.min(coupon.value, subtotal);
        coupon.usedCount += 1;
        coupon.usedBy.push(req.user._id);
        await coupon.save();
      } else {
        order.couponCode = "";
      }
    }

    const finalTotal = Math.max(
      0,
      subtotal + tax + shippingCharge - couponDiscount,
    );

    if (paymentMethod === "WALLET") {
      const userDoc = await User.findById(req.user._id);
      if (!userDoc || (userDoc.walletBalance || 0) < finalTotal) {
        return res.status(400).json({
          success: false,
          message: `Insufficient wallet balance. Available: ₹${(userDoc?.walletBalance || 0).toLocaleString("en-IN")}`,
        });
      }
      userDoc.walletBalance -= finalTotal;
      userDoc.walletTransactions.push({
        amount: finalTotal,
        type: "debit",
        description: `Payment for Order #${order.orderId}`,
        orderId: order.orderId,
      });
      await userDoc.save();
      order.walletAmountUsed = finalTotal;
      order.paymentStatus = "Paid";
        } else {
      if (useWallet) {
        const userDoc = await User.findById(req.user._id);
        if (
          userDoc &&
          (userDoc.walletBalance || 0) > 0 &&
          userDoc.walletBalance < finalTotal
        ) {
          const walletUsed = userDoc.walletBalance;
          userDoc.walletBalance -= walletUsed;
          userDoc.walletTransactions.push({
            amount: walletUsed,
            type: "debit",
            description: `Partial wallet payment for Order #${order.orderId}`,
            orderId: order.orderId,
          });
          await userDoc.save();
          order.walletAmountUsed = walletUsed;
        }
      }
      order.paymentStatus = "Pending";
    }

    order.paymentMethod = paymentMethod;
    order.subtotal = subtotal;
    order.discount = discount;
    order.tax = tax;
    order.shippingCharge = shippingCharge;
    order.couponDiscount = couponDiscount;
    order.totalAmount = finalTotal;
    order.orderStatus = "Pending";
    order.statusHistory.push({
      status: "Pending",
      note:
        paymentMethod === "WALLET"
          ? "Payment completed via NUVORA Wallet (Retry)"
          : "Order confirmed via Cash on Delivery (Retry)",
    });

    await order.save();
    res.status(200).json({ success: true, message: "Order confirmed!", order });
  } catch (error) {
    next(error);
  }
};
