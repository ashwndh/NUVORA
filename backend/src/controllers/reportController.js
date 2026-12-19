import Order from "../models/orderModel.js";
import User from "../models/userModel.js";
import Product from "../models/productModel.js";

// GET /api/admin/sales-report?filter=daily|weekly|monthly|yearly|custom&dateFrom=&dateTo=
export const getSalesReport = async (req, res, next) => {
  try {
    const { filter = "monthly", dateFrom, dateTo } = req.query;
    const now = new Date();
    let start = new Date();
    let end = new Date();
    end.setHours(23, 59, 59, 999);

    if (filter === "daily") {
      start.setHours(0, 0, 0, 0);
    } else if (filter === "weekly") {
      start.setDate(now.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (filter === "monthly") {
      start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    } else if (filter === "yearly") {
      start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    } else if (filter === "custom" && dateFrom && dateTo) {
      start = new Date(dateFrom);
      start.setHours(0, 0, 0, 0);
      end = new Date(dateTo);
      end.setHours(23, 59, 59, 999);
    } else {
      start = new Date(0);
    }

    const orders = await Order.find({
      createdAt: { $gte: start, $lte: end },
      orderStatus: { $ne: "Payment Failed" },
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .lean();

    let totalOrders = 0;
    let cancelledOrders = 0;
    let returnedOrders = 0;
    let totalRefunded = 0;
    let totalOrderAmount = 0;
    let totalReceivedAmount = 0;
    let totalOfferDiscount = 0;
    let totalCouponDiscount = 0;
    let totalTax = 0;

    const RETURN_STATUSES = [
      "Return Requested",
      "Return Approved",
      "Return Rejected",
      "Return in Transit",
      "Returned",
      "Refund Processing",
      "Refunded",
    ];

    for (const o of orders) {
      totalRefunded += o.refundedAmount || 0;

      if (o.orderStatus === "Cancelled") {
        cancelledOrders += 1;
        continue;
      }
      if (RETURN_STATUSES.includes(o.orderStatus)) {
        returnedOrders += 1;
      }

      totalOrders += 1;
      totalOrderAmount += o.totalAmount || 0;
      totalOfferDiscount += o.discount || 0;
      totalCouponDiscount += o.couponDiscount || 0;
      totalTax += o.tax || 0;

      const isPaymentReceived =
        o.paymentStatus === "Paid" ||
        o.orderStatus === "Delivered" ||
        o.paymentMethod === "RAZORPAY" ||
        o.paymentMethod === "WALLET";
      if (isPaymentReceived && o.paymentStatus !== "Refunded") {
        totalReceivedAmount += o.totalAmount || 0;
      }
    }

    res.json({
      success: true,
      summary: {
        totalOrders,
        cancelledOrders,
        returnedOrders,
        totalRefunded,
        totalOrderAmount,
        totalReceivedAmount,
        totalOfferDiscount,
        totalCouponDiscount,
        totalDeductions: totalOfferDiscount + totalCouponDiscount,
        totalTax,
      },
      orders,
    });
    
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/dashboard?period=yearly|monthly|weekly|daily
export const getDashboardAnalytics = async (req, res, next) => {
  try {
    const { period = "yearly" } = req.query;
    const now = new Date();
    let startDate = new Date(now.getFullYear(), 0, 1);

    if (period === "monthly") {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    } else if (period === "weekly") {
      startDate = new Date();
      startDate.setDate(now.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
    } else if (period === "daily") {
      startDate = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        0,
        0,
        0,
        0,
      );
    }

    const [orders, totalUsers, totalProducts] = await Promise.all([
      Order.find({
        orderStatus: { $ne: "Cancelled" },
        createdAt: { $gte: startDate },
      })
        .populate("user", "name email")
        .populate("items.product", "category brand name")
        .sort({ createdAt: -1 })
        .lean(),
      User.countDocuments({ role: "user" }),
      Product.countDocuments({ isDeleted: false }),
    ]);

    const allProducts = await Product.find()
      .populate("category", "name")
      .select("_id category brand")
      .lean();
    const productCatMap = {};
    for (const p of allProducts) {
      productCatMap[p._id.toString()] = p.category?.name || "Uncategorized";
    }

    let totalRevenue = 0;
    const chartMap = {};
    const productStats = {};
    const categoryStats = {};
    const brandStats = {};

    for (const o of orders) {
      totalRevenue += o.totalAmount || 0;
      const d = new Date(o.createdAt);

      const label =
        period === "yearly"
          ? d.toLocaleString("en-IN", { month: "short" })
          : period === "daily"
            ? d.toLocaleTimeString("en-IN", { hour: "2-digit", hour12: true })
            : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

      if (!chartMap[label])
        chartMap[label] = { name: label, revenue: 0, orders: 0 };
      chartMap[label].revenue += o.totalAmount || 0;
      chartMap[label].orders += 1;

      for (const item of o.items || []) {
        if (item.itemStatus !== "Active") continue;
        const qty = item.quantity || 1;
        const rev = (item.price || 0) * qty;

        const pName = item.name || "Product";
        if (!productStats[pName])
          productStats[pName] = { name: pName, sold: 0, revenue: 0 };
        productStats[pName].sold += qty;
        productStats[pName].revenue += rev;

        const bName = item.brand || item.product?.brand || "NUVORA";
        if (!brandStats[bName])
          brandStats[bName] = { name: bName, sold: 0, revenue: 0 };
        brandStats[bName].sold += qty;
        brandStats[bName].revenue += rev;

        const pid = (item.product?._id || item.product)?.toString();
        const cName = (pid && productCatMap[pid]) || "Watches";
        if (!categoryStats[cName])
          categoryStats[cName] = { name: cName, sold: 0, revenue: 0 };
        categoryStats[cName].sold += qty;
        categoryStats[cName].revenue += rev;
      }
    }

    const topProducts = Object.values(productStats)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 10);
    const topCategories = Object.values(categoryStats)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 10);
    const topBrands = Object.values(brandStats)
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 10);

    res.json({
      success: true,
      stats: {
        totalRevenue,
        totalOrders: orders.length,
        totalUsers,
        totalProducts,
      },
      chartData: Object.values(chartMap),
      topProducts,
      topCategories,
      topBrands,
      ledgerOrders: orders.slice(0, 100),
    });
  } catch (error) {
    next(error);
  }
};
