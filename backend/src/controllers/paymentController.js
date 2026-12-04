import Razorpay from 'razorpay';
import crypto from 'crypto';
import { placeOrderService } from '../services/orderService.js';

const getRazorpayInstance = () => {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw Object.assign(new Error('Razorpay keys are not configured in .env'), { statusCode: 500 });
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
      return res.status(400).json({ success: false, message: 'Invalid payment amount' });
    }

    const razorpay = getRazorpayInstance();
    const rzpOrder = await razorpay.orders.create({
      amount: Math.round(numAmount * 100), // paise
      currency: 'INR',
      receipt: `nuv_${Date.now()}`,
    });

    res.status(200).json({
      success: true,
      order: rzpOrder,
      key: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    next(error);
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
    } = req.body;

    const sign = `${razorpay_order_id}|${razorpay_payment_id}`;
    const expectedSign = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(sign)
      .digest('hex');

    if (expectedSign !== razorpay_signature) {
      return res.status(400).json({ success: false, message: 'Payment signature verification failed' });
    }

    const order = await placeOrderService(
      req.user._id,
      addressId,
      'RAZORPAY',
      couponCode || '',
      cartItemIds || null,
      { razorpay_order_id, razorpay_payment_id }
    );

    res.status(201).json({
      success: true,
      message: 'Payment verified and order placed successfully',
      order,
    });
  } catch (error) {
    next(error);
  }
};