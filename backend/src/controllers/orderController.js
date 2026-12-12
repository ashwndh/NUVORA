import {
  placeOrderService,
  getUserOrdersService,
  getUserOrderByIdService,
  cancelOrderService,
  requestReturnService,
  getAdminOrdersService,
  getAdminOrderByIdService,
  updateAdminOrderStatusService,
  cancelOrderItemAdminService,
} from "../services/orderService.js";

// ================= USER CONTROLLERS =================

// 1. Place Order (COD)
export const placeOrder = async (req, res, next) => {
  try {
    const { addressId, paymentMethod, couponCode, cartItemIds, useWallet } =
      req.body;
    const order = await placeOrderService(
      req.user._id,
      addressId,
      paymentMethod || "COD",
      couponCode || "",
      cartItemIds || null,
      null,
      Boolean(useWallet),
    );
    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// 2. Get My Orders
export const getMyOrders = async (req, res, next) => {
  try {
    const { search } = req.query;
    const orders = await getUserOrdersService(req.user._id, search);
    res.status(200).json({ success: true, orders });
  } catch (error) {
    next(error);
  }
};

// 3. Get Single Order Details
export const getMyOrderById = async (req, res, next) => {
  try {
    const order = await getUserOrderByIdService(req.user._id, req.params.id);
    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// 4. Cancel Order or Specific Item
export const cancelOrder = async (req, res, next) => {
  try {
    const { reason, itemId, itemIds, items } = req.body;
    const targets = itemIds && itemIds.length > 0 ? itemIds : itemId || null;
    const order = await cancelOrderService(
      req.user._id,
      req.params.id,
      reason,
      targets,
      items,
    );
    res.status(200).json({
      success: true,
      message: targets
        ? "Selected timepiece(s) cancelled and stock restored"
        : "Order cancelled and stock restored",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// 5. Request Return (Delivered Orders)
export const requestReturn = async (req, res, next) => {
  try {
    const { reason, itemIds, items } = req.body;
    const order = await requestReturnService(
      req.user._id,
      req.params.id,
      reason,
      itemIds,
      items,
    );
    res.status(200).json({
      success: true,
      message: "Return request submitted successfully",
      order,
    });
  } catch (error) {
    next(error);
  }
};

// ================= ADMIN CONTROLLERS =================

// 6. Admin: Get All Orders (Search, Filter, Sort, Pagination)
export const getAllOrdersAdmin = async (req, res, next) => {
  try {
    const { page, limit, search, status, sort, dateFrom, dateTo, month, year } =
      req.query;
    const data = await getAdminOrdersService({
      page,
      limit,
      search,
      status,
      sort,
      dateFrom,
      dateTo,
      month,
      year,
    });
    res.status(200).json({ success: true, ...data });
  } catch (error) {
    next(error);
  }
};

// 7. Admin: Get Single Order Details
export const getOrderByIdAdmin = async (req, res, next) => {
  try {
    const order = await getAdminOrderByIdService(req.params.id);
    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// 8. Admin: Update Order / Return Status
export const updateOrderStatusAdmin = async (req, res, next) => {
  try {
    const { status, adminNote } = req.body;
    const order = await updateAdminOrderStatusService(
      req.params.id,
      status,
      adminNote,
    );
    res.status(200).json({
      success: true,
      message: `Order status updated to ${status}`,
      order,
    });
  } catch (error) {
    next(error);
  }
};

// 9. Admin: Cancel Individual Order Item
export const cancelOrderItemAdmin = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const order = await cancelOrderItemAdminService(
      req.params.id,
      req.params.itemId,
      reason,
    );
    res.status(200).json({
      success: true,
      message: "Item cancelled and stock restored",
      order,
    });
  } catch (error) {
    next(error);
  }
};
