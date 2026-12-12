import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ChevronRight,
  Download,
  MapPin,
  Banknote,
  Watch,
  XCircle,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Truck,
  ShieldCheck,
  Star,
} from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import { generateInvoicePDF } from "../utils/invoiceGenerator";
import RetryPaymentModal, { openRazorpayForRetry } from "./RetryPaymentModal";
import { useAuth } from "../context/AuthContext";

const SHIPPING_STEPS = [
  { key: "Pending", label: "PLACED" },
  { key: "Pending_Proc", label: "PROCESSING" },
  { key: "Shipped", label: "SHIPPED" },
  { key: "Out for Delivery", label: "OUT FOR DELIVERY" },
  { key: "Delivered", label: "DELIVERED" },
];

const RETURN_STEPS = [
  "Return Requested",
  "Return Approved",
  "Return in Transit",
  "Returned",
  "Refund Processing",
  "Refunded",
];

const QUICK_CANCEL_REASONS = [
  "Found a better timepiece / changed preference",
  "Selected wrong color edition",
  "Delivery timeline is too long",
  "Need to update shipping address",
  "Other",
];
const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retryModalData, setRetryModalData] = useState(null);

  const handleRetryPayment = async () => {
    if (!order) return;
    try {
      const res = await api.get(`/payments/retry-check/${order._id}`);
      if (res.data.success) {
        if (!res.data.allInStock) {
          toast.error(
            "Some items are out of stock. Please review and select available items.",
          );
        }
        setRetryModalData(res.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to retry payment");
    }
  };

  // Figma Cancel Modal State (Select entire order or specific piece + Reason)
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [selectedCancelIds, setSelectedCancelIds] = useState([]);
  const [selectedCancelReason, setSelectedCancelReason] = useState(
    QUICK_CANCEL_REASONS[0],
  );
  const [cancelReason, setCancelReason] = useState("");
  const [itemCancelReasons, setItemCancelReasons] = useState({});
  const [itemCustomReasons, setItemCustomReasons] = useState({});
  const [submittingAction, setSubmittingAction] = useState(false);

  // Return Modal State (Mandatory Reason)
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState("");
  const [returnError, setReturnError] = useState("");
  // Track reviewed items
  const [reviewedItems, setReviewedItems] = useState({});

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/orders/${id}`);
      if (res.data.success) {
        setOrder(res.data.order);
        if (res.data.order.orderStatus === "Delivered") {
          const checks = await Promise.all(
            res.data.order.items.map((item) => {
              const key = `${item.product}_${item.color || ""}`;
              return api
                .get(
                  `/reviews/check?productId=${item.product}&orderId=${res.data.order._id}&variantColor=${encodeURIComponent(item.color || "")}`,
                )
                .then((r) => ({ key, reviewed: r.data.reviewed }))
                .catch(() => ({ key, reviewed: false }));
            }),
          );
          const map = {};
          checks.forEach(({ key, reviewed }) => {
            map[key] = reviewed;
          });
          setReviewedItems(map);
        }
      }
    } catch {
      toast.error("Order not found");
      navigate("/orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (selectedCancelIds.length === 0) {
      toast.error("Please select at least one product to cancel");
      return;
    }

    const payloadItems = [];
    for (const itemId of selectedCancelIds) {
      const sel = itemCancelReasons[itemId] || QUICK_CANCEL_REASONS[0];
      const custom = (itemCustomReasons[itemId] || "").trim();
      if (sel === "Other" && custom.length < 5) {
        toast.error(
          'Please write a cancellation reason (minimum 5 characters) for "Other"',
        );
        return;
      }
      payloadItems.push({
        itemId,
        reason: sel === "Other" ? custom : sel,
      });
    }

    setSubmittingAction(true);
    try {
      const res = await api.patch(`/orders/${id}/cancel`, {
        reason: payloadItems[0]?.reason || "",
        itemIds: selectedCancelIds,
        items: payloadItems,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        setShowCancelModal(false);
        setSelectedCancelReason(QUICK_CANCEL_REASONS[0]);
        setCancelReason("");
        setItemCancelReasons({});
        setItemCustomReasons({});
        setSelectedCancelIds([]);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to cancel");
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleConfirmReturn = async (e) => {
    e.preventDefault();
    if (!returnReason.trim() || returnReason.trim().length < 5) {
      setReturnError(
        "Please provide a valid return reason (minimum 5 characters)",
      );
      return;
    }

    setSubmittingAction(true);
    try {
      const res = await api.patch(`/orders/${id}/return`, {
        reason: returnReason.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        setShowReturnModal(false);
        setReturnReason("");
        setReturnError("");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to submit return request",
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-xs text-[#D0C5AF]">
          Loading order details...
        </div>
      </div>
    );
  }

  if (!order) return null;

  const isReturnFlow = RETURN_STEPS.includes(order.orderStatus);
  const activeItems = (order.items || []).filter(
    (i) => i.itemStatus === "Active",
  );
  const deliveredTime = new Date(
    order.deliveredAt || order.createdAt,
  ).getTime();
  const isWithinReturnWindow =
    Date.now() - deliveredTime <= 24 * 60 * 60 * 1000;

  const getShippingStepIndex = (status) => {
    if (status === "Pending") return 1; // Placed & Processing active
    if (status === "Shipped") return 2;
    if (status === "Out for Delivery") return 3;
    if (status === "Delivered") return 4;
    return 0;
  };

  const currentShippingIdx = getShippingStepIndex(order.orderStatus);
  const currentReturnIdx = RETURN_STEPS.indexOf(order.orderStatus);

  const expectedDate = new Date(order.createdAt);
  expectedDate.setDate(expectedDate.getDate() + 5);

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumbs */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-4 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-[11px] text-[#D0C5AF]/70 uppercase tracking-wider">
          <Link to="/" className="hover:text-[#FFE9B0]">
            Home
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <Link to="/orders" className="hover:text-[#FFE9B0]">
            My Orders
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <span className="text-[#FFE9B0] font-mono">{order.orderId}</span>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full space-y-8">
        {/* Top Title & Action Buttons (Matching Figma) */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#30463B]/40">
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
              ORDER DETAILS
            </h1>
            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-xs text-[#D0C5AF]/70">
              <span className="font-mono font-bold text-[#FFE9B0]">
                {order.orderId}
              </span>
              <span>•</span>
              <span>
                Placed on{" "}
                {new Date(order.createdAt).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "long",
                  year: "numeric",
                })}
              </span>
              <span>•</span>
              <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-sm bg-[#FFE9B0]/15 text-[#FFE9B0] border border-[#FFE9B0]/40">
                {order.orderStatus}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {order.orderStatus !== "Cancelled" && (
              <button
                type="button"
                onClick={() => generateInvoicePDF(order)}
                className="luxury-btn-outline !py-2.5 !px-4 text-xs flex items-center gap-2 cursor-pointer"
              >
                <Download size={14} /> Download Invoice
              </button>
            )}

            {(order.orderStatus === "Payment Failed" ||
              order.paymentStatus === "Failed") && (
              <button
                type="button"
                onClick={handleRetryPayment}
                className="luxury-btn-gold !py-2.5 !px-5 text-xs font-semibold cursor-pointer"
              >
                Retry Payment
              </button>
            )}

            {order.orderStatus === "Pending" && activeItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCancelIds(activeItems.map((i) => i._id));
                  setCancelReason("");
                  setShowCancelModal(true);
                }}
                className="px-4 py-2.5 rounded-sm bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-500/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <XCircle size={14} /> Cancel Order
              </button>
            )}

            {(order.orderStatus === "Delivered" ||
              isReturnFlow ||
              order.orderStatus === "Return Rejected") &&
              activeItems.length > 0 &&
              isWithinReturnWindow && (
                <button
                  type="button"
                  onClick={() => navigate(`/orders/${order._id}/return`)}
                  className="luxury-btn-gold !py-2.5 !px-4 text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw size={14} /> Request Return
                </button>
              )}
          </div>
        </div>

        {/* Payment Retry Deadline Banner */}
        {(order.orderStatus === "Payment Failed" ||
          order.paymentStatus === "Failed") &&
          (() => {
            const deadline = new Date(
              new Date(order.createdAt).getTime() + 24 * 60 * 60 * 1000,
            );
            const diffMs = deadline.getTime() - Date.now();
            const hoursLeft = Math.max(
              0,
              Math.floor(diffMs / (1000 * 60 * 60)),
            );
            const minsLeft = Math.max(
              0,
              Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)),
            );
            return (
              <div className="p-4 rounded-sm bg-amber-950/30 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Clock size={18} className="text-[#FFE9B0] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#FFE9B0]">
                      Payment Pending — Retry Before Deadline
                    </h4>
                    <p className="text-xs text-[#D0C5AF]/85 mt-1">
                      Complete payment before{" "}
                      <span className="text-white font-semibold">
                        {deadline.toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>{" "}
                      or this failed order will be automatically removed.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold px-3 py-1 rounded-sm bg-[#FFE9B0]/10 border border-[#FFE9B0]/40 text-[#FFE9B0] shrink-0 self-start sm:self-center">
                  {diffMs > 0 ? `${hoursLeft}h ${minsLeft}m left` : "Expired"}
                </span>
              </div>
            );
          })()}

        {/* Return Rejected Banner */}
        {order.orderStatus === "Return Rejected" && (
          <div className="p-4 rounded-sm bg-red-950/40 border border-red-500/40 flex items-start gap-3">
            <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-red-300">
                Return Request Rejected
              </h4>
              <p className="text-xs text-[#D0C5AF]/90 mt-1">
                Reason:{" "}
                <span className="text-white font-medium">
                  {order.returnAdminNote}
                </span>
              </p>
            </div>
          </div>
        )}

        {/* 2-Column Main Layout (Matching Figma) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT COLUMN (Tracking Timeline + Purchased Items) */}
          <div className="lg:col-span-8 space-y-6">
            {/* Tracking Timeline Card */}
            {order.orderStatus !== "Cancelled" &&
              order.orderStatus !== "Return Rejected" && (
                <div className="luxury-panel p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-heading font-semibold text-white tracking-wide flex items-center gap-2">
                      <Truck size={16} className="text-[#FFE9B0]" />
                      <span>
                        {isReturnFlow
                          ? "Return & Refund Timeline"
                          : "Tracking Timeline"}
                      </span>
                    </h2>
                    <span className="text-[11px] font-mono text-[#FFE9B0]">
                      {order.orderStatus}
                    </span>
                  </div>

                  {/* Horizontal Progress Stepper */}
                  <div className="relative flex items-start justify-between gap-2 pt-2">
                    {(isReturnFlow
                      ? RETURN_STEPS.map((s) => ({ label: s.toUpperCase() }))
                      : SHIPPING_STEPS
                    ).map((step, index) => {
                      const activeIdx = isReturnFlow
                        ? currentReturnIdx
                        : currentShippingIdx;
                      const isDone = index <= activeIdx;
                      const isCurrent = index === activeIdx;

                      return (
                        <div
                          key={step.label}
                          className="flex-1 flex flex-col items-center text-center relative"
                        >
                          <div
                            className={`w-9 h-9 rounded-sm flex items-center justify-center border transition-all z-10 ${
                              isCurrent
                                ? "bg-[#FFE9B0] text-[#131313] border-[#FFE9B0] shadow-[0_0_15px_rgba(255,233,176,0.4)]"
                                : isDone
                                  ? "bg-[#172A21] text-[#FFE9B0] border-[#FFE9B0]/60"
                                  : "bg-[#141414] text-gray-500 border-[#30463B]/50"
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 size={16} />
                            ) : (
                              <Clock size={15} />
                            )}
                          </div>
                          <span
                            className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider mt-2.5 ${
                              isDone ? "text-[#FFE9B0]" : "text-gray-500"
                            }`}
                          >
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Expected Delivery Strip */}
                  {!isReturnFlow && order.orderStatus !== "Delivered" && (
                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-sm bg-[#121212] border border-[#30463B]/50">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block">
                          EXPECTED DELIVERY
                        </span>
                        <span className="text-sm font-heading font-semibold text-white">
                          {expectedDate
                            .toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "long",
                              year: "numeric",
                            })
                            .toUpperCase()}
                        </span>
                      </div>
                      <span className="text-[11px] uppercase tracking-wider font-semibold text-[#FFE9B0] flex items-center gap-1.5">
                        <ShieldCheck size={14} /> Insured Armored Courier
                      </span>
                    </div>
                  )}

                  {/* Status History Updates */}
                  {order.statusHistory?.length > 0 && (
                    <div className="pt-4 border-t border-[#30463B]/40 space-y-2.5">
                      {[...order.statusHistory].reverse().map((entry, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#FFE9B0]" />
                            <span className="text-white font-medium">
                              {entry.status}
                            </span>
                            {entry.note && (
                              <span className="text-[#D0C5AF]/60">
                                — {entry.note}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-[#D0C5AF]/50 shrink-0">
                            {new Date(entry.updatedAt).toLocaleString("en-IN", {
                              dateStyle: "short",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            {/* Purchased Items Card */}
            <div className="luxury-panel p-6 space-y-4">
              <h2 className="text-sm font-heading font-semibold text-white tracking-wide pb-3 border-b border-[#30463B]/40">
                Purchased Items ({order.items?.length})
              </h2>

              <div className="space-y-4">
                {order.items?.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-sm bg-[#121212] border border-[#30463B]/40"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-sm bg-black border border-[#30463B]/50 overflow-hidden shrink-0">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Watch
                            size={22}
                            className="m-auto mt-5 text-gray-600"
                          />
                        )}
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-widest text-[#D4AF37] font-semibold">
                          {item.brand}
                        </span>
                        <Link
                          to={`/product/${item.product}`}
                          className="block text-sm font-medium text-white hover:text-[#FFE9B0]"
                        >
                          {item.name}
                        </Link>
                        <p className="text-xs text-[#D0C5AF]/70 mt-0.5">
                          {item.color ? `${item.color} Edition • ` : ""}Qty:{" "}
                          {item.quantity}
                        </p>
                        {item.itemStatus !== "Active" && (
                          <span className="inline-block mt-1.5 text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm bg-red-950/60 text-red-300 border border-red-500/40">
                            {item.itemStatus}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <span className="text-sm font-bold text-[#FFE9B0] font-mono">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </span>

                      {order.orderStatus === "Pending" &&
                        item.itemStatus === "Active" && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCancelIds([item._id]);
                              setCancelReason("");
                              setItemCancelReasons({});
                              setShowCancelModal(true);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-red-950/50 hover:bg-red-900/70 text-red-300 hover:text-white border border-red-500/40 text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer"
                          >
                            <XCircle size={12} />
                            <span>Cancel Item</span>
                          </button>
                        )}

                      {order.orderStatus === "Delivered" &&
                        item.itemStatus === "Active" &&
                        (reviewedItems[
                          `${item.product}_${item.color || ""}`
                        ] ? (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/review/${item.product}?orderId=${order._id}&color=${encodeURIComponent(item.color || "")}`,
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer"
                          >
                            <Star size={12} className="fill-emerald-400" />
                            <span>Reviewed ✓</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              navigate(
                                `/review/${item.product}?orderId=${order._id}&color=${encodeURIComponent(item.color || "")}`,
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#FFE9B0]/10 hover:bg-[#FFE9B0]/20 text-[#FFE9B0] border border-[#FFE9B0]/30 text-[10px] font-semibold uppercase tracking-wider transition-all cursor-pointer"
                          >
                            <Star size={12} />
                            <span>Review</span>
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (Order Summary + Payment Method + Shipping Address) */}
          <div className="lg:col-span-4 space-y-6">
            <div className="luxury-panel p-6 space-y-4">
              <h3 className="text-sm font-heading font-semibold text-white pb-3 border-b border-[#30463B]/40">
                Order Summary
              </h3>
              <div className="space-y-2.5 text-xs text-[#D0C5AF]/80">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-white font-mono">
                    ₹{order.subtotal?.toLocaleString("en-IN")}
                  </span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Discount</span>
                    <span className="font-mono">
                      - ₹{order.discount?.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
                {order.couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Coupon ({order.couponCode || "Applied"})</span>
                    <span className="font-mono">
                      - ₹{order.couponDiscount?.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST (18%)</span>
                  <span className="text-white font-mono">
                    ₹{order.tax?.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery</span>
                  <span className="text-emerald-400 font-medium">
                    {order.shippingCharge === 0
                      ? "Free"
                      : `₹${order.shippingCharge}`}
                  </span>
                </div>
                <div className="pt-3 border-t border-[#30463B]/50 flex justify-between items-baseline">
                  <span className="text-xs uppercase tracking-wider font-semibold text-white">
                    TOTAL
                  </span>
                  <span className="text-xl font-bold text-[#FFE9B0] font-mono">
                    ₹{order.totalAmount?.toLocaleString("en-IN")}
                  </span>
                </div>
                {order.refundedAmount > 0 && (
                  <div className="flex justify-between text-emerald-400 pt-1">
                    <span>Refunded to Wallet</span>
                    <span className="font-mono">
                      + ₹{order.refundedAmount?.toLocaleString("en-IN")}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="luxury-panel p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#D0C5AF]/70 pb-2 border-b border-[#30463B]/40">
                <Banknote size={15} className="text-[#FFE9B0]" />
                <h3 className="text-[11px] uppercase tracking-wider font-semibold">
                  Payment Method
                </h3>
              </div>
              <p className="text-xs font-medium text-white">
                {order.paymentMethod === "RAZORPAY"
                  ? "Razorpay (Paid Online)"
                  : order.paymentMethod === "WALLET"
                    ? "NUVORA Wallet (Paid)"
                    : "Cash on Delivery (COD)"}
              </p>{" "}
            </div>

            <div className="luxury-panel p-5 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#30463B]/40">
                <div className="flex items-center gap-2 text-[#D0C5AF]/70">
                  <MapPin size={15} className="text-[#FFE9B0]" />
                  <h3 className="text-[11px] uppercase tracking-wider font-semibold">
                    Shipping Address
                  </h3>
                </div>
                <span className="text-[9px] uppercase font-bold px-2 py-0.5 rounded-sm bg-[#FFE9B0]/15 text-[#FFE9B0]">
                  DELIVERY
                </span>
              </div>
              <div className="text-xs text-[#D0C5AF]/80 space-y-1 leading-relaxed">
                <p className="text-white font-semibold">
                  {order.shippingAddress?.fullName}
                </p>
                <p>{order.shippingAddress?.streetAddress}</p>
                <p>
                  {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
                  - {order.shippingAddress?.pincode}
                </p>
                <p className="pt-1 text-[#FFE9B0]">
                  +91 {order.shippingAddress?.phone}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ROLEX-STYLE MULTI-SELECT CANCEL MODAL */}
      {showCancelModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-2xl border border-[#D4AF37]/40 bg-[#0B1713]">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#30463B]/60">
              <div>
                <span className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37] font-semibold block">
                  CLIENT CONCIERGE SERVICES
                </span>
                <h3 className="text-lg font-heading font-medium text-white tracking-wider uppercase mt-0.5">
                  Cancel Order
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#FFE9B0] bg-[#141414] px-2.5 py-1 border border-[#30463B]/60 rounded-sm">
                {order.orderId}
              </span>
            </div>

            <form onSubmit={handleConfirmCancel} className="space-y-5">
              {/* Select Timepieces (Multi-Select Checkboxes) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="luxury-label-sm !mb-0">
                    Select Products to Cancel ({selectedCancelIds.length}/
                    {activeItems.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCancelIds(
                        selectedCancelIds.length === activeItems.length
                          ? []
                          : activeItems.map((i) => i._id),
                      )
                    }
                    className="text-[11px] uppercase tracking-wider text-[#FFE9B0] hover:underline cursor-pointer"
                  >
                    {selectedCancelIds.length === activeItems.length
                      ? "Deselect All"
                      : "Select All"}
                  </button>
                </div>

                <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                  {activeItems.map((item) => {
                    const isChecked = selectedCancelIds.includes(item._id);
                    return (
                      <div
                        key={item._id}
                        className={`rounded-sm border transition-all ${
                          isChecked
                            ? "border-[#FFE9B0] bg-[#172A21]/70 ring-1 ring-[#FFE9B0]/30"
                            : "border-[#30463B]/50 bg-[#121212] hover:border-[#FFE9B0]/40"
                        }`}
                      >
                        <div
                          onClick={() =>
                            setSelectedCancelIds((prev) =>
                              isChecked
                                ? prev.filter((idVal) => idVal !== item._id)
                                : [...prev, item._id],
                            )
                          }
                          className="flex items-center justify-between gap-3 p-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 transition-colors ${
                                isChecked
                                  ? "bg-[#FFE9B0] border-[#FFE9B0] text-[#131313]"
                                  : "border-gray-500 bg-transparent"
                              }`}
                            >
                              {isChecked && (
                                <CheckCircle2 size={12} strokeWidth={3} />
                              )}
                            </span>
                            <div className="w-12 h-12 rounded-sm bg-black border border-[#30463B]/50 overflow-hidden shrink-0">
                              {item.image && (
                                <img
                                  src={item.image}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </div>
                            <div>
                              <p className="text-[10px] uppercase tracking-widest text-[#D4AF37]">
                                {item.brand}
                              </p>
                              <p className="text-xs font-medium text-white">
                                {item.name}
                              </p>
                              <p className="text-[10px] text-[#D0C5AF]/70">
                                {item.color ? `${item.color} • ` : ""}Qty:{" "}
                                {item.quantity}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-mono font-bold text-[#FFE9B0]">
                            ₹
                            {(item.price * item.quantity).toLocaleString(
                              "en-IN",
                            )}
                          </span>
                        </div>
                        {isChecked && (
                          <div
                            className="px-3 pb-3 pt-2 border-t border-[#30463B]/40 space-y-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <label className="luxury-label-sm block text-[10px]">
                              Reason for cancelling {item.name}
                            </label>
                            <select
                              value={
                                itemCancelReasons[item._id] ||
                                QUICK_CANCEL_REASONS[0]
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                setItemCancelReasons((prev) => ({
                                  ...prev,
                                  [item._id]: val,
                                }));
                                if (val !== "Other") {
                                  setItemCustomReasons((prev) => ({
                                    ...prev,
                                    [item._id]: "",
                                  }));
                                }
                              }}
                              className="luxury-input-sm w-full text-xs"
                            >
                              {QUICK_CANCEL_REASONS.map((r) => (
                                <option
                                  key={r}
                                  value={r}
                                  className="bg-[#0B1713]"
                                >
                                  {r}
                                </option>
                              ))}
                            </select>
                            {(itemCancelReasons[item._id] ||
                              QUICK_CANCEL_REASONS[0]) === "Other" && (
                              <textarea
                                rows="2"
                                value={itemCustomReasons[item._id] || ""}
                                onChange={(e) =>
                                  setItemCustomReasons((prev) => ({
                                    ...prev,
                                    [item._id]: e.target.value,
                                  }))
                                }
                                placeholder={`Write reason for cancelling ${item.name} (min 5 characters) *`}
                                className="luxury-input-sm w-full text-xs resize-none"
                                required
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[#30463B]/50">
                <span className="text-xs text-[#D0C5AF]/70">
                  Selected Value:{" "}
                  <strong className="text-[#FFE9B0] font-mono">
                    ₹
                    {activeItems
                      .filter((i) => selectedCancelIds.includes(i._id))
                      .reduce((sum, i) => sum + i.price * i.quantity, 0)
                      .toLocaleString("en-IN")}
                  </strong>
                </span>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCancelModal(false)}
                    className="luxury-btn-outline"
                  >
                    Keep Order
                  </button>
                  <button
                    type="submit"
                    disabled={
                      submittingAction || selectedCancelIds.length === 0
                    }
                    className="luxury-btn-gold cursor-pointer disabled:opacity-40"
                  >
                    {submittingAction
                      ? "Cancelling..."
                      : selectedCancelIds.length === activeItems.length
                        ? "Cancel Entire Order"
                        : `Cancel Items (${selectedCancelIds.length})`}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RETURN REQUEST MODAL (MANDATORY REASON) */}
      {showReturnModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <h3 className="luxury-modal-title">Request Order Return</h3>
            <p className="text-xs text-[#D0C5AF]/70 mb-4">
              Please state the reason for returning this order. Our concierge
              team will review your request.
            </p>
            <form onSubmit={handleConfirmReturn} className="space-y-4">
              <div>
                <label className="luxury-label-sm mb-2 block">
                  Quick Select Reason
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {[
                    "Product Damaged",
                    "Wrong Product Delivered",
                    "Defective / Not Working",
                    "Product Not as Expected",
                    "Wrong Size / Fit",
                    "Changed Mind",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setReturnReason(preset);
                        if (returnError) setReturnError("");
                      }}
                      className={`px-2.5 py-1 rounded-sm text-[11px] border transition-colors cursor-pointer ${
                        returnReason === preset
                          ? "bg-[#FFE9B0]/15 text-[#FFE9B0] border-[#FFE9B0]"
                          : "bg-[#121C18] text-[#D0C5AF]/80 border-[#30463B]/60 hover:border-[#FFE9B0]/40"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <label className="luxury-label-sm">Return Reason *</label>
                <textarea
                  rows="3"
                  value={returnReason}
                  onChange={(e) => {
                    setReturnReason(e.target.value);
                    if (returnError) setReturnError("");
                  }}
                  placeholder="Select a reason above or describe the issue (min 5 chars)..."
                  className={`luxury-input-sm w-full ${returnError ? "luxury-input-error" : ""}`}
                />
                {returnError && (
                  <p className="luxury-error-text mt-1">{returnError}</p>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="luxury-btn-gold cursor-pointer"
                >
                  {submittingAction ? "Submitting..." : "Submit Return Request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <RetryPaymentModal
        retryData={retryModalData}
        onClose={() => setRetryModalData(null)}
      />
    </div>
  );
};

export default OrderDetails;
