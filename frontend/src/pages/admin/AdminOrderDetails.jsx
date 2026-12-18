import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  MapPin,
  User,
  Banknote,
  Watch,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const ORDER_STATUSES = [
  "Pending",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];
const ORDER_FLOW = ["Pending", "Shipped", "Out for Delivery", "Delivered"];
const RETURN_STATUSES = [
  "Return Requested",
  "Return Approved",
  "Return Rejected",
  "Return in Transit",
  "Returned",
  "Refund Processing",
  "Refunded",
];
const RETURN_FLOW = [
  "Return Requested",
  "Return Approved",
  "Return in Transit",
  "Returned",
  "Refund Processing",
  "Refunded",
];

const getStatusBadge = (status) => {
  switch (status) {
    case "Pending":
      return "bg-orange-950/60 text-orange-300 border-orange-500/40";
    case "Shipped":
      return "bg-yellow-950/60 text-yellow-300 border-yellow-500/40";
    case "Out for Delivery":
      return "bg-yellow-950/60 text-yellow-300 border-yellow-500/40";
    case "Delivered":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/40";
    case "Cancelled":
      return "bg-red-950/80 text-red-400 border-red-600/60";
    case "Return Requested":
      return "bg-red-950/60 text-red-300 border-red-500/40";
    case "Return Approved":
      return "bg-orange-950/60 text-orange-300 border-orange-500/40";
    case "Return in Transit":
      return "bg-yellow-950/60 text-yellow-300 border-yellow-500/40";
    case "Returned":
      return "bg-lime-950/60 text-lime-300 border-lime-500/40";
    case "Refund Processing":
      return "bg-teal-950/60 text-teal-300 border-teal-500/40";
    case "Refunded":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/40";
    case "Return Rejected":
      return "bg-red-950/80 text-red-400 border-red-600/60";
    default:
      return "bg-[#FFE9B0]/15 text-[#FFE9B0] border-[#FFE9B0]/40";
  }
};

const isOrderStatusDisabled = (currentStatus, targetStatus) => {
  if (currentStatus === "Payment Failed") return true;
  if (currentStatus === "Cancelled") return targetStatus !== "Cancelled";
  if (currentStatus === "Delivered") return targetStatus !== "Delivered";
  if (ORDER_FLOW.includes(currentStatus) && ORDER_FLOW.includes(targetStatus)) {
    return (
      ORDER_FLOW.indexOf(targetStatus) !== ORDER_FLOW.indexOf(currentStatus) + 1
    );
  }
  return false;
};

const isReturnStatusDisabled = (currentStatus, targetStatus) => {
  if (currentStatus === "Return Rejected")
    return targetStatus !== "Return Rejected";
  if (
    currentStatus !== "Return Requested" &&
    targetStatus === "Return Rejected"
  )
    return true;
  if (
    RETURN_FLOW.includes(currentStatus) &&
    RETURN_FLOW.includes(targetStatus)
  ) {
    return (
      RETURN_FLOW.indexOf(targetStatus) !==
      RETURN_FLOW.indexOf(currentStatus) + 1
    );
  }
  return false;
};

const AdminOrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedOrderStatus, setSelectedOrderStatus] = useState("Pending");
  const [selectedReturnStatus, setSelectedReturnStatus] =
    useState("Return Requested");
  const [adminNote, setAdminNote] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [returnNote, setReturnNote] = useState("");
  const [updating, setUpdating] = useState(false);
  const [cancellingItem, setCancellingItem] = useState(null);
  const [itemCancelReason, setItemCancelReason] = useState("");
  const [itemCancelError, setItemCancelError] = useState("");
  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/orders/${id}`);
      if (res.data.success) {
        const fetched = res.data.order;
        setOrder(fetched);
        if (ORDER_STATUSES.includes(fetched.orderStatus)) {
          setSelectedOrderStatus(fetched.orderStatus);
        } else {
          setSelectedOrderStatus("Delivered");
        }
        if (RETURN_STATUSES.includes(fetched.orderStatus)) {
          setSelectedReturnStatus(fetched.orderStatus);
        }
      }
    } catch {
      toast.error("Order not found");
      navigate("/admin/orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleCancelItemAdmin = async (e) => {
    e.preventDefault();
    if (!cancellingItem) return;
    if (!itemCancelReason.trim()) {
      setItemCancelError("Cancellation reason is required");
      return;
    }
    if (itemCancelReason.trim().length < 5) {
      setItemCancelError("Reason must be at least 5 characters");
      return;
    }
    setItemCancelError("");
    setUpdating(true);
    try {
      const res = await api.patch(
        `/admin/orders/${id}/items/${cancellingItem._id}/cancel`,
        {
          reason: itemCancelReason.trim(),
        },
      );
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        if (ORDER_STATUSES.includes(res.data.order.orderStatus)) {
          setSelectedOrderStatus(res.data.order.orderStatus);
        }
        setCancellingItem(null);
        setItemCancelReason("");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to cancel item");
    } finally {
      setUpdating(false);
    }
  };

   const handleUpdateOrderStatus = async (e) => {
    e.preventDefault();
     if (selectedOrderStatus === "Cancelled") {
      if (!adminNote.trim()) {
        setCancelError("Cancellation reason is required");
        return;
      }
      if (adminNote.trim().length < 5) {
        setCancelError("Reason must be at least 5 characters");
        return;
      }
    }
    setCancelError("");
    setUpdating(true);
    try {
      const res = await api.patch(`/admin/orders/${id}/status`, {
        status: selectedOrderStatus,
        adminNote: adminNote.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        setAdminNote("");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update order status",
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleUpdateReturnStatus = async (e) => {
    e.preventDefault();
    if (
      selectedReturnStatus === "Return Rejected" &&
      (!returnNote.trim() || returnNote.trim().length < 5)
    ) {
      toast.error(
        "A mandatory reason note (min 5 chars) is required when rejecting a return",
      );
      return;
    }

    setUpdating(true);
    try {
      const res = await api.patch(`/admin/orders/${id}/status`, {
        status: selectedReturnStatus,
        adminNote: returnNote.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        setReturnNote("");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update return status",
      );
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-12 text-center text-xs text-[#D0C5AF]">
          Loading order details...
        </div>
      </AdminLayout>
    );
  }

  if (!order) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-2 text-xs text-[#D0C5AF]/70 hover:text-[#FFE9B0] uppercase tracking-wider"
        >
          <ArrowLeft size={14} /> Back to Orders
        </Link>

        {/* Header */}
        <div className="luxury-panel p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-mono font-bold text-[#FFE9B0]">
                {order.orderId}
              </h1>
              <span
                className={`text-[10px] uppercase tracking-wider font-bold px-3 py-1 rounded-full border ${getStatusBadge(order.orderStatus)}`}
              >
                {order.orderStatus}
              </span>
            </div>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Placed on {new Date(order.createdAt).toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Return Request Banner if applicable */}
        {order.returnReason && (
          <div className="p-4 rounded-sm bg-amber-950/30 border border-amber-500/40 flex items-start gap-3">
            <AlertTriangle
              size={18}
              className="text-amber-400 shrink-0 mt-0.5"
            />
            <div className="text-xs space-y-1">
              <p className="font-semibold uppercase tracking-wider text-amber-300">
                Customer Return Reason:
              </p>
              <p className="text-white">{order.returnReason}</p>
              {order.returnAdminNote && (
                <p className="text-red-300 pt-1">
                  Admin Rejection Note:{" "}
                  <span className="font-semibold">{order.returnAdminNote}</span>
                </p>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Status Update + Ordered Items */}
          <div className="lg:col-span-8 space-y-6">
            {/* 1. Order Status Form (Normal Order Lifecycle Only) */}
            {order.orderStatus === "Payment Failed" ? (
              <div className="luxury-panel p-6 border border-amber-500/30 bg-amber-950/20">
                <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-[#FFE9B0] pb-3 border-b border-[#30463B]/40">
                  Update Order Status
                </h2>
                <p className="text-xs text-[#D0C5AF]/80 mt-3">
                  This order has{" "}
                  <span className="text-amber-300 font-semibold">
                    Payment Failed
                  </span>{" "}
                  status. Order status cannot be changed until the customer
                  completes payment.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleUpdateOrderStatus}
                className="luxury-panel p-6 space-y-4"
              >
                <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-[#FFE9B0] pb-3 border-b border-[#30463B]/40">
                  Update Order Status
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="luxury-label-sm">Order Status</label>
                    <select
                      value={selectedOrderStatus}
                      onChange={(e) => setSelectedOrderStatus(e.target.value)}
                      className="luxury-input-sm w-full"
                    >
                      {ORDER_STATUSES.map((st) => {
                        const isDisabled = isOrderStatusDisabled(
                          order.orderStatus,
                          st,
                        );
                        return (
                          <option
                            key={st}
                            value={st}
                            disabled={isDisabled}
                            title={
                              isDisabled
                                ? `Cannot revert from ${order.orderStatus} to ${st}`
                                : ""
                            }
                            className={
                              isDisabled
                                ? "bg-[#161616] text-gray-600"
                                : "bg-[#161616] text-white"
                            }
                          >
                            {st}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                               <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={updating}
                      className="luxury-btn-gold w-full py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                      <span>
                        {updating ? "Updating..." : "Save Order Status"}
                      </span>
                    </button>
                  </div>
                </div>

                           {selectedOrderStatus === "Cancelled" && (
                  <div>
                    <label className="luxury-label-sm text-red-400">
                      Cancellation Reason *
                    </label>
                    <textarea
                      rows={2}
                      value={adminNote}
                      onChange={(e) => {
                        setAdminNote(e.target.value);
                        if (cancelError) setCancelError("");
                      }}
                      placeholder="Enter reason for cancelling this order (min 5 characters)..."
                      className={`luxury-input-sm w-full ${
                        cancelError ? "!border-red-500" : ""
                      }`}
                    />
                    {cancelError && (
                      <p className="text-xs text-red-400 mt-1">{cancelError}</p>
                    )}
                  </div>
                )}
              </form>
            )}

            {/* 2. Return Status Form (ONLY shown when user has requested a return) */}
            {(Boolean(order.returnReason) ||
              RETURN_STATUSES.includes(order.orderStatus)) && (
              <form
                onSubmit={handleUpdateReturnStatus}
                className="luxury-panel p-6 space-y-4 border-amber-500/30"
              >
                <div className="flex items-center justify-between pb-3 border-b border-[#30463B]/40">
                  <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-amber-300">
                    Update Return Status
                  </h2>
                  <Link
                    to={`/admin/returns/${order._id}`}
                    className="text-[11px] uppercase tracking-wider text-[#FFE9B0] hover:underline"
                  >
                    Open Return Details →
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="luxury-label-sm">Return Status</label>
                    <select
                      value={selectedReturnStatus}
                      onChange={(e) => setSelectedReturnStatus(e.target.value)}
                      className="luxury-input-sm w-full"
                    >
                      {RETURN_STATUSES.map((st) => {
                        const isDisabled = isReturnStatusDisabled(
                          order.orderStatus,
                          st,
                        );
                        return (
                          <option
                            key={st}
                            value={st}
                            disabled={isDisabled}
                            title={
                              isDisabled
                                ? `Cannot revert from ${order.orderStatus} to ${st}`
                                : ""
                            }
                            className={
                              isDisabled
                                ? "bg-[#161616] text-gray-600"
                                : "bg-[#161616] text-white"
                            }
                          >
                            {st}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={updating}
                      className="luxury-btn-gold w-full py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <CheckCircle2 size={14} />
                      <span>
                        {updating ? "Updating..." : "Save Return Status"}
                      </span>
                    </button>
                  </div>
                </div>

                {selectedReturnStatus === "Return Rejected" && (
                  <div>
                    <label className="luxury-label-sm">
                      Rejection Reason Note (Mandatory) *
                    </label>
                    <input
                      type="text"
                      value={returnNote}
                      onChange={(e) => setReturnNote(e.target.value)}
                      placeholder="Enter mandatory reason for rejecting this return..."
                      className={`luxury-input-sm w-full ${
                        !returnNote.trim() ? "border-amber-500/60" : ""
                      }`}
                    />
                  </div>
                )}
              </form>
            )}
            {/* Items */}
            <div className="luxury-panel p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-[#30463B]/40">
                <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white">
                  Ordered Items ({order.items?.length})
                </h2>
                <div className="flex gap-2 text-[10px]">
                  <span className="px-2 py-0.5 rounded-full bg-emerald-900/40 text-emerald-300 border border-emerald-500/30">
                    Active:{" "}
                    {
                      order.items?.filter((i) => i.itemStatus === "Active")
                        .length
                    }
                  </span>
                  {order.items?.some((i) => i.itemStatus === "Cancelled") && (
                    <span className="px-2 py-0.5 rounded-full bg-red-900/40 text-red-300 border border-red-500/30">
                      Cancelled:{" "}
                      {
                        order.items?.filter((i) => i.itemStatus === "Cancelled")
                          .length
                      }
                    </span>
                  )}
                </div>
              </div>
              <div className="space-y-3">
                {order.items?.map((item) => (
                  <div
                    key={item._id}
                    className={`flex items-center justify-between gap-4 p-3.5 rounded-sm border ${
                      item.itemStatus === "Cancelled"
                        ? "bg-red-950/20 border-red-500/30 opacity-80"
                        : "bg-[#121212] border-[#30463B]/40"
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-14 h-14 rounded-sm bg-black overflow-hidden shrink-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Watch
                            size={20}
                            className="m-auto mt-4 text-gray-600"
                          />
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">
                          {item.brand}
                        </p>
                        <p className="text-sm font-medium text-white">
                          {item.name}
                        </p>
                        <p className="text-xs text-[#D0C5AF]/70">
                          {item.color ? `${item.color} • ` : ""}Qty:{" "}
                          {item.quantity} • ₹
                          {item.price?.toLocaleString("en-IN")}
                        </p>
                        {item.itemStatus !== "Active" && (
                          <div className="mt-1 space-y-0.5">
                            <span
                              className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${
                                item.itemStatus === "Cancelled"
                                  ? "bg-red-950/60 text-red-300 border-red-500/40"
                                  : "bg-amber-950/60 text-amber-300 border-amber-500/40"
                              }`}
                            >
                              {item.itemStatus}
                            </span>
                            {item.itemStatus === "Cancelled" &&
                              item.cancelReason && (
                                <p className="text-[10px] text-red-300/80 italic">
                                  Reason: {item.cancelReason}
                                </p>
                              )}
                            {item.itemStatus !== "Active" &&
                              item.itemStatus !== "Cancelled" &&
                              item.returnReason && (
                                <p className="text-[10px] text-amber-300/80 italic">
                                  Return Reason: {item.returnReason}
                                </p>
                              )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span className="text-sm font-bold text-[#FFE9B0]">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </span>
                      {["Pending", "Shipped", "Out for Delivery"].includes(
                        order.orderStatus,
                      ) &&
                        item.itemStatus === "Active" && (
                          <button
                            type="button"
                            onClick={() => {
                              setCancellingItem(item);
                              setItemCancelReason("");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-red-950/50 hover:bg-red-900/70 text-red-300 hover:text-white border border-red-500/40 text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer"
                          >
                            <XCircle size={11} />
                            <span>Cancel Item</span>
                          </button>
                        )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Customer, Shipping & Payment Summary */}
          <div className="lg:col-span-4 space-y-6">
            <div className="luxury-panel p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#FFE9B0] pb-2 border-b border-[#30463B]/40">
                <User size={16} />
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                  Customer Details
                </h3>
              </div>
              <div className="text-xs text-[#D0C5AF]/80 space-y-1">
                <p className="text-white font-semibold">{order.user?.name}</p>
                <p>{order.user?.email}</p>
                <p>{order.user?.phone || order.shippingAddress?.phone}</p>
              </div>
            </div>

            <div className="luxury-panel p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#FFE9B0] pb-2 border-b border-[#30463B]/40">
                <MapPin size={16} />
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                  Shipping Address
                </h3>
              </div>
              <div className="text-xs text-[#D0C5AF]/80 space-y-1">
                <p className="text-white font-semibold">
                  {order.shippingAddress?.fullName}
                </p>
                <p>{order.shippingAddress?.streetAddress}</p>
                <p>
                  {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
                  - {order.shippingAddress?.pincode}
                </p>
                <p>Phone: {order.shippingAddress?.phone}</p>
              </div>
            </div>

            <div className="luxury-panel p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#FFE9B0] pb-2 border-b border-[#30463B]/40">
                <Banknote size={16} />
                <h3 className="text-xs font-semibold uppercase tracking-wider">
                  Payment Summary
                </h3>
              </div>
              <div className="space-y-2 text-xs text-[#D0C5AF]/80">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-white">
                    ₹{order.subtotal?.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>GST (18%)</span>
                  <span className="text-white">
                    ₹{order.tax?.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="text-white">
                    {order.shippingCharge === 0
                      ? "Free"
                      : `₹${order.shippingCharge}`}
                  </span>
                </div>
                <div className="pt-3 border-t border-[#30463B]/50 flex justify-between items-baseline">
                  <span className="text-sm font-semibold text-white">
                    Total
                  </span>
                  <span className="text-lg font-bold text-[#FFE9B0]">
                    ₹{order.totalAmount?.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="pt-3 border-t border-[#30463B]/40 flex justify-between">
                  <span>Payment Method</span>
                  <span className="text-white font-medium">
                    {order.paymentMethod === "RAZORPAY"
                      ? "Razorpay (Online)"
                      : order.paymentMethod === "WALLET"
                        ? "NUVORA Wallet"
                        : "Cash on Delivery (COD)"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Status</span>
                  <span className="text-[#FFE9B0] font-medium">
                    {order.paymentStatus}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {cancellingItem && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <h3 className="luxury-modal-title">Cancel Item</h3>
            <p className="text-xs text-[#D0C5AF]/80 mb-4">
              Cancel{" "}
              <strong className="text-white">{cancellingItem.name}</strong>
              {cancellingItem.color ? ` (${cancellingItem.color})` : ""}? Stock
              will be restored and order total will be recalculated.
            </p>
            <form onSubmit={handleCancelItemAdmin} className="space-y-4">
                      <div>
                <label className="luxury-label-sm text-red-400">
                  Cancellation Reason *
                </label>
                <textarea
                  rows={3}
                  value={itemCancelReason}
                  onChange={(e) => {
                    setItemCancelReason(e.target.value);
                    if (itemCancelError) setItemCancelError("");
                  }}
                  placeholder="e.g., Out of stock, Damaged before dispatch, Customer requested..."
                  className={`luxury-input-sm w-full resize-none ${
                    itemCancelError ? "!border-red-500" : ""
                  }`}
                />
                {itemCancelError && (
                  <p className="text-xs text-red-400 mt-1">{itemCancelError}</p>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCancellingItem(null);
                    setItemCancelReason("");
                    setItemCancelError("");
                  }}
                  className="luxury-btn-outline"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="luxury-btn-gold cursor-pointer"
                >
                  {updating ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminOrderDetails;
