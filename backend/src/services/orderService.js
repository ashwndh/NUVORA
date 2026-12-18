import Order from "../models/orderModel.js";
import Cart from "../models/cartModel.js";
import Product from "../models/productModel.js";
import User from "../models/userModel.js";
import Coupon from "../models/couponModel.js";
import GeneralSettings from "../models/generalSettingsModel.js";
import { getActiveOffersMap, getBestSalePrice } from "../utils/offerHelper.js";
import { signOrderImages, stripS3Query } from "../utils/s3Helper.js";

// Generate unique sequential Order ID like NUV-2026-0001
const generateOrderId = async () => {
  const year = new Date().getFullYear();
  const prefix = `NUV-${year}-`;

  const lastOrder = await Order.findOne({ orderId: { $regex: `^${prefix}` } })
    .sort({ createdAt: -1 })
    .select("orderId");

  let nextSeq = 1;
  if (lastOrder?.orderId) {
    const parts = lastOrder.orderId.split("-");
    const lastNum = parseInt(parts[2], 10);
    if (!isNaN(lastNum)) nextSeq = lastNum + 1;
  }

  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
};

// Adjust stock for a product (and its matching color variant if applicable)
const adjustProductStock = async (productId, color, delta) => {
  const product = await Product.findById(productId);
  if (!product) return;

  if (color && Array.isArray(product.variants) && product.variants.length > 0) {
    const variant = product.variants.find(
      (v) => v.color.toLowerCase() === color.toLowerCase(),
    );
    if (variant) {
      variant.stock = Math.max(0, variant.stock + delta);
      product.stock = product.variants.reduce(
        (sum, v) => sum + (v.stock || 0),
        0,
      );
      product.markModified("variants");
      await product.save();
      return;
    }
  }

  product.stock = Math.max(0, (product.stock || 0) + delta);
  await product.save();
};

// Helper: calculate totals from active items
const calculateTotals = (
  items,
  shippingConfig = { deliveryCharge: 150, freeShippingThreshold: 2999 },
) => {
  const activeItems = items.filter((i) => i.itemStatus !== "Cancelled");
  if (activeItems.length === 0) {
    return {
      subtotal: 0,
      discount: 0,
      tax: 0,
      shippingCharge: 0,
      totalAmount: 0,
    };
  }

  let subtotal = 0;
  let discount = 0;

  activeItems.forEach((item) => {
    subtotal += item.price * item.quantity;
    if (item.regularPrice > item.price) {
      discount += (item.regularPrice - item.price) * item.quantity;
    }
  });

  const tax = Math.round(subtotal * 0.18); // 18% GST
  const threshold = shippingConfig.freeShippingThreshold ?? 2999;
  const charge = shippingConfig.deliveryCharge ?? 150;
  const shippingCharge = subtotal > threshold ? 0 : charge;
  const totalAmount = subtotal + tax + shippingCharge;

  return { subtotal, discount, tax, shippingCharge, totalAmount };
};

// Helper: recalculate remaining totals & exact refund delta after partial cancel or return refund
const recalculateRemainingOrderTotals = (order) => {
  const prevTotal = order.totalAmount || 0;
  const prevSubtotal = order.subtotal || 0;
  const prevCouponDiscount = order.couponDiscount || 0;
  const prevShippingCharge = order.shippingCharge || 0;

  const keptItems = (order.items || []).filter(
    (i) => !["Cancelled", "Refunded"].includes(i.itemStatus),
  );

  if (keptItems.length === 0) {
    order.subtotal = 0;
    order.discount = 0;
    order.tax = 0;
    order.shippingCharge = 0;
    order.couponDiscount = 0;
    order.totalAmount = 0;
    return { refundAmount: Math.max(0, prevTotal), remainingCount: 0 };
  }

  let newSubtotal = 0;
  let newDiscount = 0;
  keptItems.forEach((item) => {
    newSubtotal += item.price * item.quantity;
    if (item.regularPrice > item.price) {
      newDiscount += (item.regularPrice - item.price) * item.quantity;
    }
  });

  const newTax = Math.round(newSubtotal * 0.18);
  const newShippingCharge = prevShippingCharge;
  const newCouponDiscount =
    prevCouponDiscount > 0 && prevSubtotal > 0
      ? Math.min(
          newSubtotal + newTax,
          Math.round((prevCouponDiscount * newSubtotal) / prevSubtotal),
        )
      : 0;
  const newTotalAmount = Math.max(
    0,
    newSubtotal + newTax + newShippingCharge - newCouponDiscount,
  );

  order.subtotal = newSubtotal;
  order.discount = newDiscount;
  order.tax = newTax;
  order.shippingCharge = newShippingCharge;
  order.couponDiscount = newCouponDiscount;
  order.totalAmount = newTotalAmount;

  return {
    refundAmount: Math.max(0, prevTotal - newTotalAmount),
    remainingCount: keptItems.length,
  };
};

// 1. Place Order (COD)
export const placeOrderService = async (
  userId,
  addressId,
  paymentMethod = "COD",
  couponCode = "",
  cartItemIds = null,
  paymentDetails = null,
  useWallet = false,
) => {
  const user = await User.findById(userId);
  if (!user)
    throw Object.assign(new Error("User not found"), { statusCode: 404 });

  const selectedAddress = user.addresses?.id(addressId);
  if (!selectedAddress) {
    throw Object.assign(new Error("Please select a valid delivery address"), {
      statusCode: 400,
    });
  }

  const cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    populate: { path: "category", select: "isDeleted" },
  });

  if (!cart || cart.items.length === 0) {
    throw Object.assign(new Error("Your bag is empty"), { statusCode: 400 });
  }

  const targetIds =
    Array.isArray(cartItemIds) && cartItemIds.length > 0
      ? cartItemIds.map(String)
      : null;
  const itemsToOrder = targetIds
    ? cart.items.filter((i) => targetIds.includes(i._id.toString()))
    : cart.items;

  if (itemsToOrder.length === 0) {
    throw Object.assign(
      new Error("Please select at least one available item to order"),
      { statusCode: 400 },
    );
  }

  const offerMaps = await getActiveOffersMap();
  const orderItems = [];

  for (const cartItem of itemsToOrder) {
    const prod = cartItem.product;
    if (!prod || prod.isDeleted || (prod.category && prod.category.isDeleted)) {
      throw Object.assign(
        new Error(`"${prod?.name || "A timepiece"}" is no longer available`),
        { statusCode: 400 },
      );
    }

    let variant = null;
    if (cartItem.color && prod.variants?.length > 0) {
      variant = prod.variants.find(
        (v) => v.color.toLowerCase() === cartItem.color.toLowerCase(),
      );
    }

    const availableStock = variant ? variant.stock : prod.stock;
    if (availableStock < cartItem.quantity) {
      throw Object.assign(
        new Error(
          `Insufficient stock for ${prod.name}${cartItem.color ? ` (${cartItem.color})` : ""}. Available: ${availableStock}`,
        ),
        { statusCode: 400 },
      );
    }

    const activeRegPrice =
      variant?.regularPrice > 0 ? variant.regularPrice : prod.regularPrice;
    const rawSalePrice =
      variant?.regularPrice > 0 ? variant.salePrice : prod.salePrice;
    const { salePrice: activeSalePrice } = getBestSalePrice(
      activeRegPrice,
      rawSalePrice,
      prod._id,
      prod.category,
      offerMaps,
    );
    const effectivePrice =
      activeSalePrice && activeSalePrice < activeRegPrice
        ? activeSalePrice
        : activeRegPrice;

    orderItems.push({
      product: prod._id,
      name: prod.name,
      brand: prod.brand,
      image: stripS3Query(
        cartItem.image || variant?.images?.[0] || prod.images?.[0] || "",
      ),
      color: cartItem.color || null,
      colorCode: cartItem.colorCode || variant?.colorCode || null,
      quantity: cartItem.quantity,
      price: effectivePrice,
      regularPrice: activeRegPrice,
      itemStatus: "Active",
    });
  }

  // Atomically deduct stock for each item (prevents race condition overselling)
  const deductedItems = [];
  try {
    for (const item of orderItems) {
      let updated = null;
      if (item.color) {
        updated = await Product.findOneAndUpdate(
          {
            _id: item.product,
            variants: {
              $elemMatch: {
                color: { $regex: new RegExp(`^${item.color}$`, "i") },
                stock: { $gte: item.quantity },
              },
            },
          },
          {
            $inc: { "variants.$.stock": -item.quantity, stock: -item.quantity },
          },
          { new: true },
        );
      } else {
        updated = await Product.findOneAndUpdate(
          { _id: item.product, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { new: true },
        );
      }

      if (!updated) {
        throw Object.assign(
          new Error(
            `Insufficient stock for ${item.name}${item.color ? ` (${item.color})` : ""}. Another customer just purchased it.`,
          ),
          { statusCode: 400 },
        );
      }
      deductedItems.push(item);
    }
  } catch (err) {
    for (const prev of deductedItems) {
      await adjustProductStock(prev.product, prev.color, prev.quantity);
    }
    throw err;
  }

  const generalSettings = (await GeneralSettings.findOne().lean()) || {
    deliveryCharge: 150,
    freeShippingThreshold: 2999,
  };
  const { subtotal, discount, tax, shippingCharge, totalAmount } =
    calculateTotals(orderItems, generalSettings);

  let appliedCouponCode = "";
  let couponDiscount = 0;

  let appliedCouponDoc = null;
  if (couponCode && couponCode.trim() !== "") {
    const found = await Coupon.findOne({
      code: couponCode.trim().toUpperCase(),
    });
    if (!found || !found.isActive) {
      throw Object.assign(new Error("Invalid or inactive coupon code"), {
        statusCode: 400,
      });
    }
    if (new Date(found.expiryDate) < new Date()) {
      throw Object.assign(new Error("This coupon has expired"), {
        statusCode: 400,
      });
    }
    if (found.usageLimit !== null && found.usedCount >= found.usageLimit) {
      throw Object.assign(new Error("Coupon usage limit reached"), {
        statusCode: 400,
      });
    }
 
    if (found.firstOrderOnly) {
      const priorOrderCount = await Order.countDocuments({
        user: userId,
        orderStatus: { $nin: ["Cancelled", "Payment Failed"] },
      });
      if (priorOrderCount > 0) {
        throw Object.assign(
          new Error("This welcome coupon is valid only on your first order"),
          { statusCode: 400 },
        );
      }
    }
    if (subtotal < found.minOrder) {
      throw Object.assign(
        new Error(
          `Minimum order of ₹${found.minOrder.toLocaleString("en-IN")} required for ${found.code}`,
        ),
        { statusCode: 400 },
      );
    }
    appliedCouponDoc = found;
    appliedCouponCode = found.code;
    if (found.type === "percentage") {
      const raw = Math.round((subtotal * found.value) / 100);
      couponDiscount = found.maxDiscount
        ? Math.min(raw, found.maxDiscount)
        : raw;
    } else {
      couponDiscount = Math.min(found.value, subtotal);
    }
  }
  const finalTotalAmount = Math.max(0, totalAmount - couponDiscount);
  if (finalTotalAmount > 500000) {
    for (const prev of deductedItems) {
      await adjustProductStock(prev.product, prev.color, prev.quantity);
    }
    throw Object.assign(
      new Error(
        "Only ₹5,00,000 per order is allowed. Please select prioritized products within ₹5,00,000.",
      ),
      { statusCode: 400 },
    );
  }
  let walletAmountUsed = 0;
  if (paymentMethod === "WALLET") {
    walletAmountUsed = finalTotalAmount;
  } else if (useWallet && (user.walletBalance || 0) > 0) {
    walletAmountUsed = Math.min(user.walletBalance, finalTotalAmount);
  }

  const remainingPayable = Math.max(0, finalTotalAmount - walletAmountUsed);

  if (paymentMethod === "COD" && remainingPayable > 60000) {
    for (const prev of deductedItems) {
      await adjustProductStock(prev.product, prev.color, prev.quantity);
    }
    throw Object.assign(
      new Error("Cash on Delivery is available only for orders up to ₹60,000"),
      { statusCode: 400 },
    );
  }

  const orderId = await generateOrderId();
  let initialPaymentStatus = "Pending";

  if (paymentMethod === "WALLET") {
    if ((user.walletBalance || 0) < finalTotalAmount) {
      for (const prev of deductedItems) {
        await adjustProductStock(prev.product, prev.color, prev.quantity);
      }
      throw Object.assign(
        new Error(
          `Insufficient wallet balance. Available: ₹${(user.walletBalance || 0).toLocaleString("en-IN")}`,
        ),
        { statusCode: 400 },
      );
    }
    user.walletBalance -= finalTotalAmount;
    user.walletTransactions.push({
      amount: finalTotalAmount,
      type: "debit",
      description: `Payment for Order #${orderId}`,
      orderId,
    });
    await user.save();
    initialPaymentStatus = "Paid";
  } else {
    if (walletAmountUsed > 0) {
      user.walletBalance -= walletAmountUsed;
      user.walletTransactions.push({
        amount: walletAmountUsed,
        type: "debit",
        description: `Partial wallet payment for Order #${orderId}`,
        orderId,
      });
      await user.save();
    }
    if (paymentMethod === "RAZORPAY" || remainingPayable === 0) {
      initialPaymentStatus = "Paid";
    }
  }

  const orderNote =
    paymentMethod === "RAZORPAY"
      ? walletAmountUsed > 0
        ? `Order placed via Razorpay + ₹${walletAmountUsed.toLocaleString("en-IN")} Wallet`
        : "Order placed via Razorpay (Online Payment)"
      : paymentMethod === "WALLET"
        ? "Order placed via NUVORA Wallet"
        : walletAmountUsed > 0
          ? `Order placed via COD + ₹${walletAmountUsed.toLocaleString("en-IN")} Wallet`
          : "Order placed via Cash on Delivery";

  const order = await Order.create({
    orderId,
    user: userId,
    items: orderItems,
    shippingAddress: {
      fullName: selectedAddress.fullName,
      phone: selectedAddress.phone,
      streetAddress: selectedAddress.streetAddress,
      city: selectedAddress.city,
      state: selectedAddress.state,
      pincode: selectedAddress.pincode,
    },
    paymentMethod,
    paymentStatus: initialPaymentStatus,
    walletAmountUsed,
    razorpayOrderId: paymentDetails?.razorpay_order_id || "",
    razorpayPaymentId: paymentDetails?.razorpay_payment_id || "",
    subtotal,
    discount,
    couponCode: appliedCouponCode,
    couponDiscount,
    tax,
    shippingCharge,
    totalAmount: finalTotalAmount,
    orderStatus: "Pending",
    statusHistory: [{ status: "Pending", note: orderNote }],
  });

  if (appliedCouponDoc) {
    appliedCouponDoc.usedCount += 1;
    appliedCouponDoc.usedBy.push(userId);
    await appliedCouponDoc.save();
  }

  // Remove only the ordered items from cart (keep unselected/unlisted items)

  if (targetIds) {
    cart.items = cart.items.filter(
      (i) => !targetIds.includes(i._id.toString()),
    );
  } else {
    cart.items = [];
  }
  await cart.save();

  return order;
};

// Record a Payment Failed Razorpay Order WITHOUT deducting stock
export const createFailedRazorpayOrderService = async (
  userId,
  addressId,
  couponCode = "",
  cartItemIds = null,
  errorReason = "Payment failed or cancelled",
) => {
  const user = await User.findById(userId);
  if (!user)
    throw Object.assign(new Error("User not found"), { statusCode: 404 });

  const selectedAddress = user.addresses?.id(addressId);
  if (!selectedAddress) {
    throw Object.assign(new Error("Please select a valid delivery address"), {
      statusCode: 400,
    });
  }

  const cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    populate: { path: "category", select: "isDeleted" },
  });
  if (!cart || cart.items.length === 0) {
    throw Object.assign(new Error("Your bag is empty"), { statusCode: 400 });
  }

  const targetIds =
    Array.isArray(cartItemIds) && cartItemIds.length > 0
      ? cartItemIds.map(String)
      : null;
  const itemsToOrder = targetIds
    ? cart.items.filter((i) => targetIds.includes(i._id.toString()))
    : cart.items;

  if (itemsToOrder.length === 0) {
    throw Object.assign(new Error("No items found to record order"), {
      statusCode: 400,
    });
  }

  const offerMaps = await getActiveOffersMap();
  const orderItems = [];

  for (const cartItem of itemsToOrder) {
    const prod = cartItem.product;
    if (!prod || prod.isDeleted) continue;

    let variant = null;
    if (cartItem.color && prod.variants?.length > 0) {
      variant = prod.variants.find((v) => v.color === cartItem.color);
    } else if (prod.variants?.length > 0) {
      variant = prod.variants[0];
    }

    const activeRegPrice =
      variant?.regularPrice > 0 ? variant.regularPrice : prod.regularPrice;
    const rawSalePrice =
      variant?.regularPrice > 0 ? variant.salePrice : prod.salePrice;
    const { salePrice: activeSalePrice } = getBestSalePrice(
      activeRegPrice,
      rawSalePrice,
      prod._id,
      prod.category,
      offerMaps,
    );
    const unitPrice =
      activeSalePrice && activeSalePrice < activeRegPrice
        ? activeSalePrice
        : activeRegPrice;
    const itemImage = variant?.images?.[0] || prod.images?.[0] || "";

    orderItems.push({
      product: prod._id,
      name: prod.name,
      brand: prod.brand,
      color: variant?.color || cartItem.color || "",
      image: itemImage,
      price: unitPrice,
      regularPrice: activeRegPrice,
      quantity: cartItem.quantity,
      itemStatus: "Active",
    });
  }

  const generalSettings = (await GeneralSettings.findOne().lean()) || {
    deliveryCharge: 150,
    freeShippingThreshold: 2999,
  };
  const { subtotal, discount, tax, shippingCharge, totalAmount } =
    calculateTotals(orderItems, generalSettings);

  let appliedCouponCode = "";
  let couponDiscount = 0;
  if (couponCode && couponCode.trim() !== "") {
    const found = await Coupon.findOne({
      code: couponCode.trim().toUpperCase(),
      isActive: true,
    });
    if (found && subtotal >= found.minOrder) {
      appliedCouponCode = found.code;
      couponDiscount =
        found.type === "percentage"
          ? Math.min(
              Math.round((subtotal * found.value) / 100),
              found.maxDiscount || Infinity,
            )
          : Math.min(found.value, subtotal);
    }
  }

  const finalTotalAmount = Math.max(0, totalAmount - couponDiscount);
  const orderId = await generateOrderId();

  const order = await Order.create({
    orderId,
    user: userId,
    items: orderItems,
    shippingAddress: {
      fullName: selectedAddress.fullName,
      phone: selectedAddress.phone,
      streetAddress: selectedAddress.streetAddress,
      city: selectedAddress.city,
      state: selectedAddress.state,
      pincode: selectedAddress.pincode,
    },
    paymentMethod: "RAZORPAY",
    paymentStatus: "Failed",
    subtotal,
    discount,
    couponCode: appliedCouponCode,
    couponDiscount,
    tax,
    shippingCharge,
    totalAmount: finalTotalAmount,
    orderStatus: "Payment Failed",
    statusHistory: [{ status: "Payment Failed", note: errorReason }],
  });

  if (targetIds) {
    cart.items = cart.items.filter(
      (i) => !targetIds.includes(i._id.toString()),
    );
  } else {
    cart.items = [];
  }
  await cart.save();

  return order;
};

const cleanupExpiredFailedOrders = async () => {
  const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await Order.deleteMany({
    orderStatus: "Payment Failed",
    createdAt: { $lte: cutoff24h },
  });
};

// 2. Get User Orders (with Search)
export const getUserOrdersService = async (userId, search = "") => {
  await cleanupExpiredFailedOrders();
  const query = { user: userId };
  if (search && search.trim() !== "") {
    const regex = { $regex: search.trim(), $options: "i" };
    query.$or = [{ orderId: regex }, { "items.name": regex }];
  }

  const orders = await Order.find(query).sort({ createdAt: -1 });
  return Promise.all(orders.map(signOrderImages));
};

// 3. Get Single User Order
export const getUserOrderByIdService = async (userId, orderId) => {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order)
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });
  return signOrderImages(order);
};

// 4. Cancel Entire Order or Specific Items (Only while Pending)
export const cancelOrderService = async (
  userId,
  orderId,
  reason = "",
  itemIds = null,
  itemReasons = null,
) => {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order)
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });

  if (order.orderStatus !== "Pending") {
    throw Object.assign(
      new Error("Order cannot be cancelled after it has been shipped"),
      { statusCode: 400 },
    );
  }

  const targetIds = Array.isArray(itemIds) ? itemIds : itemIds ? [itemIds] : [];

  const reasonMap = {};
  if (Array.isArray(itemReasons)) {
    itemReasons.forEach((entry) => {
      if (entry.itemId) reasonMap[entry.itemId.toString()] = entry.reason || "";
    });
  }

  if (targetIds.length > 0) {
    let cancelledNames = [];
    for (const id of targetIds) {
      const targetItem = order.items.id(id);
      if (targetItem && targetItem.itemStatus === "Active") {
        const itemReason = reasonMap[id.toString()] ?? reason;
        targetItem.itemStatus = "Cancelled";
        targetItem.cancelReason = itemReason?.trim() || "Cancelled by customer";
        await adjustProductStock(
          targetItem.product,
          targetItem.color,
          targetItem.quantity,
        );
        cancelledNames.push(targetItem.name);
      }
    }

    if (cancelledNames.length === 0) {
      throw Object.assign(new Error("No active items selected to cancel"), {
        statusCode: 400,
      });
    }

    const { refundAmount: refundAmt, remainingCount } =
      recalculateRemainingOrderTotals(order);
    const remainingActive = remainingCount > 0;

    if (
      order.paymentStatus === "Paid" ||
      order.paymentMethod === "RAZORPAY" ||
      order.paymentMethod === "WALLET"
    ) {
      if (refundAmt > 0) {
        order.refundedAmount = (order.refundedAmount || 0) + refundAmt;
        const orderUser = await User.findById(order.user);
        if (orderUser) {
          orderUser.walletBalance = (orderUser.walletBalance || 0) + refundAmt;
          orderUser.walletTransactions.push({
            amount: refundAmt,
            type: "credit",
            description: `Direct refund for cancelled item(s) in Order #${order.orderId}`,
            orderId: order.orderId,
          });
          await orderUser.save();
        }
      }
      if (!remainingActive) order.paymentStatus = "Refunded";
    }

    if (!remainingActive) {
      order.orderStatus = "Cancelled";
      order.cancelReason = reason?.trim() || "All items cancelled by customer";
      order.statusHistory.push({
        status: "Cancelled",
        note: order.cancelReason,
      });
    } else {
      order.statusHistory.push({
        status: "Pending",
        note: `Cancelled: ${cancelledNames.join(", ")}${reason?.trim() ? ` (${reason.trim()})` : ""}`,
      });
    }
  } else {
    for (const item of order.items) {
      if (item.itemStatus === "Active") {
        item.itemStatus = "Cancelled";
        item.cancelReason = reason?.trim() || "Cancelled by customer";
        await adjustProductStock(item.product, item.color, item.quantity);
      }
    }
    if (
      (order.paymentStatus === "Paid" ||
        order.paymentMethod === "RAZORPAY" ||
        order.paymentMethod === "WALLET") &&
      order.totalAmount > 0
    ) {
      const fullRefundAmt = order.totalAmount;
      order.refundedAmount = (order.refundedAmount || 0) + fullRefundAmt;
      const orderUser = await User.findById(order.user);
      if (orderUser) {
        orderUser.walletBalance =
          (orderUser.walletBalance || 0) + fullRefundAmt;
        orderUser.walletTransactions.push({
          amount: fullRefundAmt,
          type: "credit",
          description: `Direct refund for cancelled Order #${order.orderId}`,
          orderId: order.orderId,
        });
        await orderUser.save();
      }
      order.paymentStatus = "Refunded";
    }

    order.orderStatus = "Cancelled";
    order.cancelReason = reason?.trim() || "Cancelled by customer";
    order.statusHistory.push({ status: "Cancelled", note: order.cancelReason });
  }

  await order.save();
  return order;
};

// 5. Request Return (Only when Delivered, Mandatory Reason)
export const requestReturnService = async (
  userId,
  orderId,
  reason,
  itemIds = null,
  itemReasons = null,
) => {
  const order = await Order.findOne({ _id: orderId, user: userId });
  if (!order)
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });

  const RETURNABLE_STATUSES = [
    "Delivered",
    "Return Requested",
    "Return Approved",
    "Return Rejected",
    "Return in Transit",
    "Returned",
    "Refund Processing",
    "Refunded",
  ];
  if (!RETURNABLE_STATUSES.includes(order.orderStatus)) {
    throw Object.assign(
      new Error("Return can only be requested for delivered orders"),
      { statusCode: 400 },
    );
  }

  const deliveredTime = new Date(
    order.deliveredAt || order.createdAt,
  ).getTime();
  if (Date.now() - deliveredTime > 24 * 60 * 60 * 1000) {
    throw Object.assign(
      new Error(
        "Return window expired. Returns are only allowed within 24 hours of delivery.",
      ),
      { statusCode: 400 },
    );
  }

  let returnedNames = [];
  let summaryNotes = [];

  if (Array.isArray(itemReasons) && itemReasons.length > 0) {
    for (const entry of itemReasons) {
      if (!entry.reason || entry.reason.trim().length < 5) {
        throw Object.assign(
          new Error(
            "Please provide a valid return reason (minimum 5 characters) for each selected item",
          ),
          { statusCode: 400 },
        );
      }
      const targetItem = order.items.id(entry.itemId);
      if (targetItem && targetItem.itemStatus === "Active") {
        const returnQty = Math.min(
          Math.max(1, Number(entry.quantity) || targetItem.quantity),
          targetItem.quantity,
        );
        if (returnQty < targetItem.quantity) {
          targetItem.quantity -= returnQty;
          const itemObj = targetItem.toObject();
          delete itemObj._id;
          order.items.push({
            ...itemObj,
            quantity: returnQty,
            itemStatus: "Return Requested",
            returnReason: entry.reason.trim(),
          });
        } else {
          targetItem.itemStatus = "Return Requested";
          targetItem.returnReason = entry.reason.trim();
        }
        returnedNames.push(`${targetItem.name} (x${returnQty})`);
        summaryNotes.push(
          `${targetItem.name} (x${returnQty}): ${entry.reason.trim()}`,
        );
      }
    }
    if (returnedNames.length === 0) {
      throw Object.assign(new Error("No active items selected to return"), {
        statusCode: 400,
      });
    }
  } else {
    if (!reason || reason.trim().length < 5) {
      throw Object.assign(
        new Error(
          "Please provide a valid return reason (minimum 5 characters)",
        ),
        { statusCode: 400 },
      );
    }
    const targetIds = Array.isArray(itemIds)
      ? itemIds
      : itemIds
        ? [itemIds]
        : [];
    if (targetIds.length > 0) {
      for (const id of targetIds) {
        const targetItem = order.items.id(id);
        if (targetItem && targetItem.itemStatus === "Active") {
          targetItem.itemStatus = "Return Requested";
          targetItem.returnReason = reason.trim();
          returnedNames.push(targetItem.name);
        }
      }
      if (returnedNames.length === 0) {
        throw Object.assign(new Error("No active items selected to return"), {
          statusCode: 400,
        });
      }
    } else {
      order.items.forEach((item) => {
        if (item.itemStatus === "Active") {
          item.itemStatus = "Return Requested";
          item.returnReason = reason.trim();
          returnedNames.push(item.name);
        }
      });
    }
    summaryNotes.push(`${returnedNames.join(", ")}: ${reason.trim()}`);
  }

  order.orderStatus = "Return Requested";
  order.returnReason = summaryNotes.join(" | ");
  order.statusHistory.push({
    status: "Return Requested",
    note: `Return requested (${summaryNotes.join(" | ")})`,
  });

   await order.save();
  return signOrderImages(order);
};

// ================= ADMIN ORDER SERVICES =================

// 6. Get All Orders for Admin (Search, Filter, Sort, Pagination)
export const getAdminOrdersService = async ({
  page = 1,
  limit = 10,
  search = "",
  status = "all",
  sort = "newest",
  dateFrom = "",
  dateTo = "",
  month = "",
  year = "",
}) => {
  await cleanupExpiredFailedOrders();
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.max(1, parseInt(limit, 10) || 10);
  const skip = (pageNum - 1) * limitNum;

  const query = {};
  if (status === "returns_only") {
    query.orderStatus = {
      $in: [
        "Return Requested",
        "Return Approved",
        "Return Rejected",
        "Return in Transit",
        "Returned",
        "Refund Processing",
        "Refunded",
      ],
    };
  } else if (status && status !== "all") {
    query.orderStatus = status;
  }

  if (search && search.trim() !== "") {
    const regex = { $regex: search.trim(), $options: "i" };
    const matchingUsers = await User.find({
      $or: [{ name: regex }, { email: regex }],
    }).select("_id");
    const userIds = matchingUsers.map((u) => u._id);

    query.$or = [
      { orderId: regex },
      { "shippingAddress.fullName": regex },
      { user: { $in: userIds } },
    ];
  }

  // Date range filter
  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
    if (dateTo) {
      const end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
      query.createdAt.$lte = end;
    }
  } else if (month && year) {
    const start = new Date(parseInt(year), parseInt(month) - 1, 1);
    const end = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59, 999);
    query.createdAt = { $gte: start, $lte: end };
  } else if (year && !month) {
    const start = new Date(parseInt(year), 0, 1);
    const end = new Date(parseInt(year), 11, 31, 23, 59, 59, 999);
    query.createdAt = { $gte: start, $lte: end };
  }

  let sortObj = { createdAt: -1 };
  if (sort === "oldest") sortObj = { createdAt: 1 };
  else if (sort === "amount_high") sortObj = { totalAmount: -1 };
  else if (sort === "amount_low") sortObj = { totalAmount: 1 };

  const [orders, totalOrders] = await Promise.all([
    Order.find(query)
      .populate("user", "name email phone")
      .sort(sortObj)
      .skip(skip)
      .limit(limitNum),
    Order.countDocuments(query),
  ]);

  return {
    orders: await Promise.all(orders.map(signOrderImages)),
    totalOrders,
    totalPages: Math.ceil(totalOrders / limitNum) || 1,
    currentPage: pageNum,
  };
};

// 7. Get Single Order for Admin
export const getAdminOrderByIdService = async (orderId) => {
  const order = await Order.findById(orderId).populate(
    "user",
    "name email phone",
  );
  if (!order)
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });
  return signOrderImages(order);
};

// 8. Admin Update Order / Return Status
export const updateAdminOrderStatusService = async (
  orderId,
  newStatus,
  adminNote = "",
) => {
  const order = await Order.findById(orderId);
  if (!order)
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });

  if (
    newStatus === "Return Rejected" &&
    (!adminNote || adminNote.trim().length < 5)
  ) {
    throw Object.assign(
      new Error("A mandatory reason note is required when rejecting a return"),
      { statusCode: 400 },
    );
  }

  const prevStatus = order.orderStatus;

  const ORDER_FLOW = ["Pending", "Shipped", "Out for Delivery", "Delivered"];
  const RETURN_FLOW = [
    "Return Requested",
    "Return Approved",
    "Return in Transit",
    "Returned",
    "Refund Processing",
    "Refunded",
  ];

  if (prevStatus === "Payment Failed") {
    throw Object.assign(
      new Error("Payment Failed orders cannot be updated by admin"),
      { statusCode: 400 },
    );
  }
  if (prevStatus === "Cancelled" && newStatus !== "Cancelled") {
    throw Object.assign(new Error("Cancelled orders cannot be reverted"), {
      statusCode: 400,
    });
  }
  if (prevStatus === "Delivered" && newStatus === "Cancelled") {
    throw Object.assign(new Error("Delivered orders cannot be cancelled"), {
      statusCode: 400,
    });
  }
  if (
    newStatus === "Cancelled" &&
    (!adminNote || adminNote.trim().length < 5)
  ) {
    throw Object.assign(
      new Error("Please provide a cancellation reason (minimum 5 characters)"),
      { statusCode: 400 },
    );
  }
  if (
    ORDER_FLOW.includes(prevStatus) &&
    ORDER_FLOW.includes(newStatus) &&
    ORDER_FLOW.indexOf(newStatus) !== ORDER_FLOW.indexOf(prevStatus) + 1
  ) {
    throw Object.assign(
      new Error(`Can only move to the next step. Current: ${prevStatus}`),
      { statusCode: 400 },
    );
  }
  if (prevStatus === "Return Rejected" && newStatus !== "Return Rejected") {
    throw Object.assign(new Error("Rejected return cannot be changed"), {
      statusCode: 400,
    });
  }
  if (
    RETURN_FLOW.includes(prevStatus) &&
    RETURN_FLOW.includes(newStatus) &&
    RETURN_FLOW.indexOf(newStatus) !== RETURN_FLOW.indexOf(prevStatus) + 1
  ) {
    throw Object.assign(
      new Error(`Can only move to the next step. Current: ${prevStatus}`),
      { statusCode: 400 },
    );
  }

     // Restore stock and refund paid amount to wallet if admin cancels an uncancelled order
  if (newStatus === "Cancelled" && prevStatus !== "Cancelled") {
    order.cancelReason = adminNote.trim();
    for (const item of order.items) {
      if (item.itemStatus === "Active") {
        item.cancelReason = adminNote.trim();
      }
    }
    for (const item of order.items) {
      if (item.itemStatus === "Active") {
        item.itemStatus = "Cancelled";
        await adjustProductStock(item.product, item.color, item.quantity);
      }
    }

    const { refundAmount } = recalculateRemainingOrderTotals(order);
    const isPrepaid =
      order.paymentStatus === "Paid" ||
      ((order.paymentMethod === "RAZORPAY" ||
        order.paymentMethod === "WALLET") &&
        order.paymentStatus !== "Failed");
    const finalRefund = isPrepaid
      ? refundAmount
      : Math.max(0, (order.walletAmountUsed || 0) - (order.refundedAmount || 0));

    if (finalRefund > 0) {
      order.refundedAmount = (order.refundedAmount || 0) + finalRefund;
      const orderUser = await User.findById(order.user);
      if (orderUser) {
        orderUser.walletBalance = (orderUser.walletBalance || 0) + finalRefund;
        orderUser.walletTransactions.push({
          amount: finalRefund,
          type: "credit",
          description: `Refund for cancelled Order #${order.orderId} by Admin`,
          orderId: order.orderId,
        });
        await orderUser.save();
      }
      order.paymentStatus = "Refunded";
    } else if (isPrepaid) {
      order.paymentStatus = "Refunded";
    }
  }

  if (newStatus === "Returned" && prevStatus !== "Returned") {
    for (const item of order.items) {
      if (
        ["Return Requested", "Return Approved", "Return in Transit"].includes(
          item.itemStatus,
        )
      ) {
        item.itemStatus = "Returned";
        await adjustProductStock(item.product, item.color, item.quantity);
      }
    }
  }

  // Allow only forward status updates.
  if (
    [
      "Return Approved",
      "Return Rejected",
      "Return in Transit",
      "Refund Processing",
      "Refunded",
    ].includes(newStatus)
  ) {
    const targetIdx = RETURN_FLOW.indexOf(newStatus);
    order.items.forEach((item) => {
      if (newStatus === "Return Rejected") {
        if (item.itemStatus === "Return Requested") {
          item.itemStatus = "Return Rejected";
        }
      } else if (RETURN_FLOW.includes(item.itemStatus)) {
        const currIdx = RETURN_FLOW.indexOf(item.itemStatus);
        if (currIdx < targetIdx) {
          item.itemStatus = newStatus;
        }
      }
    });
  }

  if (newStatus === "Return Rejected") {
    order.returnAdminNote = adminNote.trim();
  }
  if (newStatus === "Delivered") {
    order.deliveredAt = new Date();
    order.paymentStatus = "Paid";
  }
  if (newStatus === "Refunded" && prevStatus !== "Refunded") {
    const { refundAmount, remainingCount } =
      recalculateRemainingOrderTotals(order);
    order.paymentStatus = remainingCount === 0 ? "Refunded" : "Paid";
    if (refundAmount > 0) {
      order.refundedAmount = (order.refundedAmount || 0) + refundAmount;
      const orderUser = await User.findById(order.user);
      if (orderUser) {
        orderUser.walletBalance = (orderUser.walletBalance || 0) + refundAmount;
        orderUser.walletTransactions.push({
          amount: refundAmount,
          type: "credit",
          description: `Refund for returned item(s) in Order #${order.orderId}`,
          orderId: order.orderId,
        });
        await orderUser.save();
      }
    }
  } else if (newStatus === "Refunded") {
    const remainingCount = order.items.filter(
      (i) => !["Cancelled", "Refunded"].includes(i.itemStatus),
    ).length;
    order.paymentStatus = remainingCount === 0 ? "Refunded" : "Paid";
  }
  order.orderStatus = newStatus;
  order.statusHistory.push({
    status: newStatus,
    note: adminNote?.trim() || `Status updated to ${newStatus} by Admin`,
  });

  await order.save();
  return order;
};

// 9. Admin: Cancel Individual Item
export const cancelOrderItemAdminService = async (
  orderId,
  itemId,
  reason = "",
) => {
  if (!reason || reason.trim().length < 5) {
    throw Object.assign(
      new Error("Please provide a cancellation reason (minimum 5 characters)"),
      { statusCode: 400 },
    );
  }

  const order = await Order.findById(orderId);
  if (!order)
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });

  if (!["Pending", "Shipped", "Out for Delivery"].includes(order.orderStatus)) {
    throw Object.assign(
      new Error(`Cannot cancel item when order is ${order.orderStatus}`),
      { statusCode: 400 },
    );
  }

  const targetItem = order.items.id(itemId);
  if (!targetItem || targetItem.itemStatus !== "Active") {
    throw Object.assign(new Error("Active item not found in order"), {
      statusCode: 400,
    });
  }

  targetItem.itemStatus = "Cancelled";
  targetItem.cancelReason = reason?.trim() || "Cancelled by Admin";
  await adjustProductStock(
    targetItem.product,
    targetItem.color,
    targetItem.quantity,
  );

  const { refundAmount, remainingCount } =
    recalculateRemainingOrderTotals(order);
  const remainingActive = remainingCount > 0;

  if (
    order.paymentStatus === "Paid" ||
    order.paymentMethod === "RAZORPAY" ||
    order.paymentMethod === "WALLET"
  ) {
    if (refundAmount > 0) {
      order.refundedAmount = (order.refundedAmount || 0) + refundAmount;
      const orderUser = await User.findById(order.user);
      if (orderUser) {
        orderUser.walletBalance = (orderUser.walletBalance || 0) + refundAmount;
        orderUser.walletTransactions.push({
          amount: refundAmount,
          type: "credit",
          description: `Direct refund for cancelled item(s) in Order #${order.orderId}`,
          orderId: order.orderId,
        });
        await orderUser.save();
      }
    }
    if (!remainingActive) order.paymentStatus = "Refunded";
  }

  if (!remainingActive) {
    order.orderStatus = "Cancelled";
    order.cancelReason = targetItem.cancelReason;
    order.statusHistory.push({
      status: "Cancelled",
      note: `All items cancelled by Admin (${targetItem.cancelReason})`,
    });
  } else {
    order.statusHistory.push({
      status: order.orderStatus,
      note: `Admin cancelled ${targetItem.name}${reason?.trim() ? ` (${reason.trim()})` : ""}`,
    });
  }

  await order.save();
  return order;
};
