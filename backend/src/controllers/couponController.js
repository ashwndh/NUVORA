import Coupon from "../models/couponModel.js";
import Order from "../models/orderModel.js";

const ensureWelcomeCoupon = async () => {
  const existing = await Coupon.findOne({ code: "WELCOME10" });
  if (!existing) {
    const expiry = new Date();
    expiry.setFullYear(expiry.getFullYear() + 5);
    await Coupon.create({
      code: "WELCOME10",
      description: "First Order Welcome Offer — 10% OFF (up to ₹1,000)",
      type: "percentage",
      value: 10,
      minOrder: 1000,
      maxDiscount: 1000,
      expiryDate: expiry,
      usageLimit: null,
      firstOrderOnly: true,
      isActive: true,
    });
  }
};
// ================= ADMIN CONTROLLERS =================

// POST /api/admin/coupons
export const createCoupon = async (req, res, next) => {
  try {
    const {
      code,
      description,
      type,
      value,
      minOrder,
      maxDiscount,
      expiryDate,
      usageLimit,
    } = req.body;

    const cleanCode = (code || "").trim().toUpperCase();
    if (!cleanCode || !/^[A-Z0-9]{3,20}$/.test(cleanCode)) {
      return res.status(400).json({
        success: false,
        message: "Coupon code must be 3–20 alphanumeric characters (no spaces)",
      });
    }

    const exists = await Coupon.findOne({ code: cleanCode });
    if (exists) {
      return res
        .status(400)
        .json({ success: false, message: "Coupon code already exists" });
    }

    if (!["percentage", "flat"].includes(type)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid coupon type" });
    }

    const numValue = Number(value);
    const numMinOrder = Number(minOrder) || 0;
    if (isNaN(numValue) || numValue <= 0) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Discount value must be greater than 0",
        });
    }
    if (type === "percentage" && numValue > 90) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Percentage discount cannot exceed 90%",
        });
    }
    if (type === "flat" && numMinOrder > 0 && numValue >= numMinOrder) {
      return res.status(400).json({
        success: false,
        message: "Flat discount must be less than Minimum Order amount",
      });
    }

    const exp = new Date(expiryDate);
    if (!expiryDate || isNaN(exp.getTime()) || exp <= new Date()) {
      return res
        .status(400)
        .json({ success: false, message: "Expiry date must be in the future" });
    }
    exp.setHours(23, 59, 59, 999);

    const coupon = await Coupon.create({
      code: cleanCode,
      description: (description || "").trim(),
      type,
      value: numValue,
      minOrder: numMinOrder,
      maxDiscount:
        type === "percentage" && maxDiscount ? Number(maxDiscount) : null,
      expiryDate: exp,
      usageLimit: usageLimit ? Number(usageLimit) : null,
    });

    res
      .status(201)
      .json({ success: true, message: "Coupon created successfully", coupon });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/coupons
export const getAllCouponsAdmin = async (req, res, next) => {
  try {
    await ensureWelcomeCoupon();
    const { search = "", page = 1, limit = 10 } = req.query;
    const query = search.trim()
      ? { code: { $regex: search.trim(), $options: "i" } }
      : {};

    const currentPage = Math.max(1, parseInt(page, 10) || 1);
    const perPage = Math.max(1, parseInt(limit, 10) || 10);
    const skip = (currentPage - 1) * perPage;

    const [coupons, total] = await Promise.all([
      Coupon.find(query).sort({ createdAt: -1 }).skip(skip).limit(perPage),
      Coupon.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / perPage) || 1;
    res.json({
      success: true,
      coupons,
      total,
      page: currentPage,
      totalPages,
    });
  } catch (error) {
    next(error);
  }
};
// PUT /api/admin/coupons/:id
export const updateCoupon = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      code,
      description,
      type,
      value,
      minOrder,
      maxDiscount,
      expiryDate,
      usageLimit,
    } = req.body;

    const coupon = await Coupon.findById(id);
    if (!coupon)
      return res
        .status(404)
        .json({ success: false, message: "Coupon not found" });

    const cleanCode = (code || "").trim().toUpperCase();
    if (!cleanCode || !/^[A-Z0-9]{3,20}$/.test(cleanCode)) {
      return res.status(400).json({
        success: false,
        message: "Coupon code must be 3–20 alphanumeric characters (no spaces)",
      });
    }

    const exists = await Coupon.findOne({ code: cleanCode, _id: { $ne: id } });
    if (exists) {
      return res
        .status(400)
        .json({ success: false, message: "Coupon code already exists" });
    }

    if (!["percentage", "flat"].includes(type)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid coupon type" });
    }

    const numValue = Number(value);
    const numMinOrder = Number(minOrder) || 0;
    if (isNaN(numValue) || numValue <= 0) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Discount value must be greater than 0",
        });
    }
    if (type === "percentage" && numValue > 90) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Percentage discount cannot exceed 90%",
        });
    }
    if (type === "flat" && numMinOrder > 0 && numValue >= numMinOrder) {
      return res.status(400).json({
        success: false,
        message: "Flat discount must be less than Minimum Order amount",
      });
    }

    const exp = new Date(expiryDate);
    if (!expiryDate || isNaN(exp.getTime())) {
      return res
        .status(400)
        .json({ success: false, message: "Please enter a valid expiry date" });
    }
    exp.setHours(23, 59, 59, 999);

    coupon.code = cleanCode;
    coupon.description = (description || "").trim();
    coupon.type = type;
    coupon.value = numValue;
    coupon.minOrder = numMinOrder;
    coupon.maxDiscount =
      type === "percentage" && maxDiscount ? Number(maxDiscount) : null;
    coupon.expiryDate = exp;
    coupon.usageLimit = usageLimit ? Number(usageLimit) : null;

    await coupon.save();
    res.json({ success: true, message: "Coupon updated successfully", coupon });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/coupons/:id/toggle
export const toggleCouponStatus = async (req, res, next) => {
  try {
    const coupon = await Coupon.findById(req.params.id);
    if (!coupon)
      return res
        .status(404)
        .json({ success: false, message: "Coupon not found" });
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    res.json({
      success: true,
      message: `Coupon ${coupon.isActive ? "activated" : "deactivated"}`,
      coupon,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/coupons/:id
export const deleteCoupon = async (req, res, next) => {
  try {
    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon)
      return res
        .status(404)
        .json({ success: false, message: "Coupon not found" });
    res.json({ success: true, message: "Coupon deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// ================= USER CONTROLLERS =================

// GET /api/coupons
export const getAvailableCoupons = async (req, res, next) => {
  try {
    await ensureWelcomeCoupon();
    const now = new Date();
    const [coupons, priorOrderCount] = await Promise.all([
      Coupon.find({
        isActive: true,
        expiryDate: { $gte: now },
      }).sort({ createdAt: -1 }),
      Order.countDocuments({
        user: req.user._id,
        orderStatus: { $nin: ["Cancelled", "Payment Failed"] },
      }),
    ]);

    const validCoupons = coupons.filter(
      (c) =>
        (!c.firstOrderOnly || priorOrderCount === 0) &&
        (c.usageLimit === null ||
          (c.usedCount < c.usageLimit &&
            !c.usedBy.some((u) => u.toString() === req.user._id.toString()))),
    );

    res.json({ success: true, coupons: validCoupons });
  } catch (error) {
    next(error);
  }
};

// POST /api/coupons/apply
export const validateCoupon = async (req, res, next) => {
  try {
    const { code, subtotal } = req.body;
    const cleanCode = (code || "").trim().toUpperCase();
    if (!cleanCode) {
      return res
        .status(400)
        .json({ success: false, message: "Please enter a coupon code" });
    }

    const coupon = await Coupon.findOne({ code: cleanCode });
    if (!coupon || !coupon.isActive) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid or inactive coupon code" });
    }
    if (new Date(coupon.expiryDate) < new Date()) {
      return res
        .status(400)
        .json({ success: false, message: "This coupon has expired" });
    }
    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      return res
        .status(400)
        .json({ success: false, message: "Coupon usage limit reached" });
    }
    if (
      coupon.usageLimit !== null &&
      coupon.usedBy.some((u) => u.toString() === req.user._id.toString())
    ) {
      return res
        .status(400)
        .json({ success: false, message: "You have already used this coupon" });
    }
    if (coupon.firstOrderOnly) {
      const priorOrderCount = await Order.countDocuments({
        user: req.user._id,
        orderStatus: { $nin: ["Cancelled", "Payment Failed"] },
      });
      if (priorOrderCount > 0) {
        return res.status(400).json({
          success: false,
          message: "This welcome coupon is valid only on your first order",
        });
      }
    }

    const numSubtotal = Number(subtotal) || 0;
    if (numSubtotal < coupon.minOrder) {
      return res.status(400).json({
        success: false,
        message: `Minimum order of ₹${coupon.minOrder.toLocaleString("en-IN")} required for ${coupon.code}`,
      });
    }

    const discountAmount =
      coupon.type === "percentage"
        ? Math.min(
            Math.round((numSubtotal * coupon.value) / 100),
            coupon.maxDiscount || Infinity,
          )
        : Math.min(coupon.value, numSubtotal);

    res.json({ success: true, coupon, discountAmount });
  } catch (error) {
    next(error);
  }
};
