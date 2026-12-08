import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, required: true },
    brand: { type: String, default: '' },
    image: { type: String, default: '' },
    color: { type: String, default: null },
    colorCode: { type: String, default: null },
    quantity: { type: Number, required: true, min: 1 },
    price: { type: Number, required: true, min: 0 },
    regularPrice: { type: Number, default: 0 },
    itemStatus: {
      type: String,
      enum: [
        'Active',
        'Cancelled',
        'Return Requested',
        'Return Approved',
        'Return Rejected',
        'Return in Transit',
        'Returned',
        'Refund Processing',
        'Refunded',
      ],
      default: 'Active',
    },
    cancelReason: { type: String, default: '' },
    returnReason: { type: String, default: '' },
  },
  { _id: true }
);

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    shippingAddress: {
      fullName: { type: String, required: true },
      phone: { type: String, required: true },
      streetAddress: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
    },
     paymentMethod: {
      type: String,
      enum: ['COD', 'RAZORPAY', 'WALLET'],
      default: 'COD',
    },
    paymentStatus: {
      type: String,
      enum: ['Pending', 'Paid', 'Failed', 'Refunded'],
      default: 'Pending',
    },
    walletAmountUsed: {
      type: Number,
      default: 0,
      min: 0,
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },

        subtotal: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    couponCode: { type: String, default: '' },
    couponDiscount: { type: Number, default: 0, min: 0 },
    tax: { type: Number, required: true, min: 0 },
    shippingCharge: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    refundedAmount: { type: Number, default: 0, min: 0 },
    orderStatus: {
      type: String,
      enum: [
        'Payment Failed',
        'Pending',
        'Shipped',
        'Out for Delivery',
        'Delivered',
        'Cancelled',
        'Return Requested',
        'Return Approved',
        'Return Rejected',
        'Return in Transit',
        'Returned',
        'Refund Processing',
        'Refunded',
      ],
      default: 'Pending',
    },
    cancelReason: { type: String, default: '' },
    returnReason: { type: String, default: '' },
    returnAdminNote: { type: String, default: '' },
    deliveredAt: { type: Date, default: null },
    statusHistory: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Order = mongoose.model('Order', orderSchema);
export default Order;