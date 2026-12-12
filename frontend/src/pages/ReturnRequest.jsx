import { useState, useEffect } from "react";
import {
  Link,
  useParams,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Watch,
  CheckCircle2,
  Clock,
  ShieldCheck,
  MapPin,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const RETURN_REASONS = [
  "Product damaged",
  "Wrong product received",
  "Product not as expected",
  "Defective / Not working properly",
  "Changed my mind",
  "Other",
];

const RETURN_STEPS = [
  "Return Requested",
  "Approved",
  "Pickup Scheduled",
  "Returned",
  "Refund Processing",
  "Refunded",
];

const ReturnRequest = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [itemSelections, setItemSelections] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/orders/${id}`);
        if (res.data.success) {
          setOrder(res.data.order);
          const actives = (res.data.order.items || []).filter(
            (i) => i.itemStatus === "Active",
          );
          const initial = {};
          actives.forEach((item) => {
            initial[item._id] = {
              checked: actives.length === 1,
              quantity: item.quantity,
              reason: "Product damaged",
              details: "",
            };
          });
          setItemSelections(initial);

          const returnStatuses = [
            "Return Requested",
            "Return Approved",
            "Return in Transit",
            "Returned",
            "Refund Processing",
            "Refunded",
            "Return Rejected",
          ];
          if (
            searchParams.get("view") === "status" ||
            (returnStatuses.includes(res.data.order.orderStatus) &&
              actives.length === 0)
          ) {
            setSubmitted(true);
          }
        }
      } catch {
        toast.error("Order not found");
        navigate("/orders");
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, navigate]);

  const toggleItemSelect = (itemId) => {
    setItemSelections((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], checked: !prev[itemId]?.checked },
    }));
  };

  const updateItemField = (itemId, field, value) => {
    setItemSelections((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], [field]: value },
    }));
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    const actives = (order?.items || []).filter(
      (i) => i.itemStatus === "Active",
    );
    const chosen = actives.filter((i) => itemSelections[i._id]?.checked);

    if (chosen.length === 0) {
      toast.error("Please select at least one product to return");
      return;
    }

    const payloadItems = [];
    for (const item of chosen) {
      const sel = itemSelections[item._id] || {};
      if (
        sel.reason === "Other" &&
        (!sel.details || sel.details.trim().length < 5)
      ) {
        toast.error(
          `Please describe your reason for "${item.name}" (min 5 characters)`,
        );
        return;
      }
      const finalReason = sel.details?.trim()
        ? `${sel.reason} — ${sel.details.trim()}`
        : sel.reason;
      payloadItems.push({
        itemId: item._id,
        reason: finalReason,
        quantity: sel.quantity || item.quantity,
      });
    }

    setSubmitting(true);
    try {
      const res = await api.patch(`/orders/${id}/return`, {
        items: payloadItems,
      });
      if (res.data.success) {
        setOrder(res.data.order);
        setSubmitted(true);
        setSearchParams({ view: "status" }, { replace: true });
        toast.success("Return request submitted successfully");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to submit return request",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-xs text-[#D0C5AF]/70">
          Loading return request details...
        </div>
      </div>
    );
  }

  if (!order) return null;

  const activeItems =
    order.items?.filter((i) => i.itemStatus === "Active") || [];
  const selectedReturnItems = activeItems.filter(
    (i) => itemSelections[i._id]?.checked,
  );
  const unrefundedItems = (order.items || []).filter(
    (i) => !["Cancelled", "Refunded"].includes(i.itemStatus),
  );
  const orderItemsSubtotal = unrefundedItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0,
  );
  const selectedSubtotal = selectedReturnItems.reduce(
    (sum, i) => sum + i.price * (itemSelections[i._id]?.quantity || i.quantity),
    0,
  );
  const remainingSubtotal = Math.max(0, orderItemsSubtotal - selectedSubtotal);
  let estimatedRefund = 0;
  if (selectedReturnItems.length > 0) {
    if (remainingSubtotal === 0) {
      estimatedRefund = order.totalAmount || 0;
    } else {
      const remainingTax = Math.round(remainingSubtotal * 0.18);
      const remainingCoupon =
        (order.couponDiscount || 0) > 0 && orderItemsSubtotal > 0
          ? Math.min(
              remainingSubtotal + remainingTax,
              Math.round(
                ((order.couponDiscount || 0) * remainingSubtotal) /
                  orderItemsSubtotal,
              ),
            )
          : 0;
      const remainingTotal = Math.max(
        0,
        remainingSubtotal +
          remainingTax +
          (order.shippingCharge || 0) -
          remainingCoupon,
      );
      estimatedRefund = Math.max(0, (order.totalAmount || 0) - remainingTotal);
    }
  }

  const deliveredDate = order.deliveredAt
    ? new Date(order.deliveredAt)
    : new Date(order.createdAt);
  const lastReturnDate = new Date(
    deliveredDate.getTime() + 24 * 60 * 60 * 1000,
  );

  // ================= VIEW 2: RETURN REQUEST SUBMITTED  =================
  if (submitted) {
    const estimatedPickup = new Date(order.updatedAt || order.createdAt);
    estimatedPickup.setDate(estimatedPickup.getDate() + 2);

    const RETURN_FLOW_ORDER = [
      "Return Requested",
      "Return Approved",
      "Return in Transit",
      "Returned",
      "Refund Processing",
      "Refunded",
    ];
    const currentReturnStepIdx = Math.max(
      0,
      RETURN_FLOW_ORDER.indexOf(order.orderStatus),
    );
    const returnedSummaryItems = (order.items || []).filter(
      (i) => i.itemStatus !== "Active" && i.itemStatus !== "Cancelled",
    );
    const displayItems =
      returnedSummaryItems.length > 0
        ? returnedSummaryItems
        : order.items || [];

    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />

        <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-14 flex-1 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-[#FFE9B0]/15 border border-[#FFE9B0]/50 flex items-center justify-center text-[#FFE9B0] mb-5">
            <CheckCircle2 size={28} />
          </div>

          <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] uppercase tracking-[0.15em]">
            {order.orderStatus === "Refunded"
              ? "Return & Refund Completed"
              : order.orderStatus === "Return Rejected"
                ? "Return Request Rejected"
                : "Return Request Submitted"}
          </h1>
          <p className="text-xs text-[#D0C5AF]/75 max-w-md mt-3 leading-relaxed">
            {order.orderStatus === "Refunded" ? (
              <>
                Your return for Order{" "}
                <span className="text-[#FFE9B0] font-mono">
                  #{order.orderId}
                </span>{" "}
                has been processed and refunded to your{" "}
                <span className="text-[#FFE9B0]">NUVORA Wallet</span>.
              </>
            ) : order.orderStatus === "Return Rejected" ? (
              <>
                Your return request for Order{" "}
                <span className="text-[#FFE9B0] font-mono">
                  #{order.orderId}
                </span>{" "}
                was rejected.{" "}
                {order.returnAdminNote
                  ? `Reason: ${order.returnAdminNote}`
                  : ""}
              </>
            ) : (
              <>
                Your return request for Order{" "}
                <span className="text-[#FFE9B0] font-mono">
                  #{order.orderId}
                </span>{" "}
                has been submitted successfully. Current status:{" "}
                <span className="text-[#FFE9B0] font-semibold">
                  {order.orderStatus}
                </span>
                .
              </>
            )}
          </p>
          <p className="text-[11px] text-[#D0C5AF]/60 mt-2">
            Refunds are credited directly to your{" "}
            <span className="text-[#FFE9B0]">NUVORA Wallet</span> after pickup
            &amp; quality inspection.
          </p>
          {/* Product Summary Card */}
          <div className="luxury-panel p-5 w-full max-w-lg mt-8 flex items-center gap-4 text-left">
            <div className="w-20 h-20 rounded-sm bg-black overflow-hidden shrink-0 border border-[#30463B]/60">
              {displayItems[0]?.image ? (
                <img
                  src={displayItems[0].image}
                  alt={displayItems[0].name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Watch size={24} className="m-auto mt-6 text-gray-600" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-white">
                {displayItems[0]?.name}
                {displayItems.length > 1
                  ? ` + ${displayItems.length - 1} more`
                  : ""}
              </p>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-[#D0C5AF]/70">
                <div>
                  <span className="block uppercase text-[#D0C5AF]/50">
                    Return Requested On
                  </span>
                  <span className="text-white">
                    {new Date(
                      order.updatedAt || order.createdAt,
                    ).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div>
                  <span className="block uppercase text-[#D0C5AF]/50">
                    Estimated Pickup
                  </span>
                  <span className="text-white">
                    {estimatedPickup.toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
              <span className="inline-block text-[9px] uppercase tracking-widest font-bold px-2.5 py-0.5 rounded-sm bg-[#FFE9B0]/15 text-[#FFE9B0] border border-[#FFE9B0]/40">
                {order.orderStatus === "Return Requested"
                  ? "Under Review"
                  : order.orderStatus}
              </span>
            </div>
          </div>

          {/* Return Progress Bar */}
          <div className="w-full mt-10 pt-8 border-t border-[#30463B]/40">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 mb-6">
              Return Process Timeline
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {RETURN_STEPS.map((step, idx) => {
                const isCurrent = idx === currentReturnStepIdx;
                const isDone = idx <= currentReturnStepIdx;
                return (
                  <div key={step} className="flex flex-col items-center gap-2">
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                        isCurrent
                          ? "bg-[#FFE9B0] text-[#0B1713] border-[#FFE9B0]"
                          : isDone
                            ? "bg-[#172A21] text-[#FFE9B0] border-[#FFE9B0]/70"
                            : "bg-[#121C18] text-[#D0C5AF]/50 border-[#30463B]"
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <span
                      className={`text-[10px] leading-tight ${
                        isDone
                          ? "text-[#FFE9B0] font-semibold"
                          : "text-[#D0C5AF]/60"
                      }`}
                    >
                      {step}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-center gap-3 mt-10">
            <Link
              to={`/orders/${order._id}`}
              className="luxury-btn-gold !px-6 text-xs"
            >
              View Order Details
            </Link>
            {activeItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setSearchParams({}, { replace: true });
                }}
                className="luxury-btn-outline !px-6 text-xs"
              >
                Return Another Item
              </button>
            )}
            <Link to="/shop" className="luxury-btn-outline !px-6 text-xs">
              Continue Shopping
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ================= VIEW 1: RETURN REQUEST FORM =================
  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 space-y-6">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#D0C5AF]/60">
          <Link to="/" className="hover:text-[#FFE9B0]">
            Home
          </Link>
          <ChevronRight size={11} />
          <Link to="/orders" className="hover:text-[#FFE9B0]">
            My Orders
          </Link>
          <ChevronRight size={11} />
          <Link to={`/orders/${order._id}`} className="hover:text-[#FFE9B0]">
            Order Details
          </Link>
          <ChevronRight size={11} />
          <span className="text-[#FFE9B0]">Return Request</span>
        </div>

        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
            ORDER #{" "}
            <span className="font-mono text-[#FFE9B0]">{order.orderId}</span>
          </h1>
          <p className="text-xs text-[#D0C5AF]/70 mt-1">
            Initiate a return request for your recent Cash on Delivery purchase.
          </p>
        </div>

        <form
          onSubmit={handleSubmitReturn}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* LEFT COLUMN: Select Items + Individual Reasons */}
          <div className="lg:col-span-7 space-y-4">
            <div className="luxury-panel p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-[#30463B]/40">
                <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white">
                  Select Products to Return
                </h2>
                <span className="text-[11px] text-[#FFE9B0]">
                  {selectedReturnItems.length} of {activeItems.length} selected
                </span>
              </div>

              {activeItems.map((item) => {
                const sel = itemSelections[item._id] || {
                  checked: false,
                  reason: "Product damaged",
                  details: "",
                };
                return (
                  <div
                    key={item._id}
                    className={`rounded-sm border transition-colors ${
                      sel.checked
                        ? "bg-[#172620] border-[#FFE9B0]/60"
                        : "bg-[#121C18] border-[#30463B]/40"
                    }`}
                  >
                    <label className="flex items-center justify-between gap-4 p-3.5 cursor-pointer">
                      <div className="flex items-center gap-3.5">
                        <input
                          type="checkbox"
                          checked={!!sel.checked}
                          onChange={() => toggleItemSelect(item._id)}
                          className="w-4 h-4 accent-[#FFE9B0] cursor-pointer shrink-0"
                        />
                        <div className="w-14 h-14 rounded-sm bg-black overflow-hidden shrink-0 border border-[#30463B]/50">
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
                          <p className="text-sm font-medium text-white">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-[#D0C5AF]/70">
                            {item.color ? `${item.color} • ` : ""}Qty:{" "}
                            {item.quantity}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[#FFE9B0] shrink-0">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </span>
                    </label>
                    {/* Individual Return Reason for this product */}
                    {sel.checked && (
                      <div className="px-4 pb-4 pt-2 border-t border-[#30463B]/40 space-y-3">
                        {item.quantity > 1 && (
                          <div>
                            <label className="luxury-label-sm block mb-1.5">
                              Return Quantity (Max {item.quantity}) *
                            </label>
                            <select
                              value={sel.quantity || item.quantity}
                              onChange={(e) =>
                                updateItemField(
                                  item._id,
                                  "quantity",
                                  Number(e.target.value),
                                )
                              }
                              className="luxury-input-sm w-32"
                            >
                              {Array.from(
                                { length: item.quantity },
                                (_, idx) => idx + 1,
                              ).map((q) => (
                                <option
                                  key={q}
                                  value={q}
                                  className="bg-[#0B1713]"
                                >
                                  {q}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                        <div>
                          <label className="luxury-label-sm block mb-1.5">
                            Reason for returning {item.name} *
                          </label>

                          <select
                            value={sel.reason}
                            onChange={(e) =>
                              updateItemField(
                                item._id,
                                "reason",
                                e.target.value,
                              )
                            }
                            className="luxury-input-sm w-full"
                          >
                            {RETURN_REASONS.map((r) => (
                              <option
                                key={r}
                                value={r}
                                className="bg-[#0B1713]"
                              >
                                {r}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="luxury-label-sm block mb-1">
                            Additional Details{" "}
                            {sel.reason === "Other"
                              ? "(Mandatory) *"
                              : "(Optional)"}
                          </label>
                          <textarea
                            rows={2}
                            value={sel.details}
                            onChange={(e) =>
                              updateItemField(
                                item._id,
                                "details",
                                e.target.value,
                              )
                            }
                            placeholder={`Describe the issue with ${item.name}...`}
                            className="luxury-input-sm w-full resize-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN: Return Summary + COD Refund Details + Pickup Address */}
          <div className="lg:col-span-5 space-y-5">
            {/* Return Summary */}
            <div className="luxury-panel p-6 space-y-4">
              <h2 className="text-base font-heading font-medium text-white pb-3 border-b border-[#30463B]/50">
                Return Summary
              </h2>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#D0C5AF]/70">Selected Products</span>
                  <span className="text-white font-medium text-right">
                    {selectedReturnItems.length === 0
                      ? "None selected"
                      : `${selectedReturnItems[0].name}${selectedReturnItems.length > 1 ? ` (+${selectedReturnItems.length - 1})` : ""}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D0C5AF]/70">Order #</span>
                  <span className="font-mono text-white">{order.orderId}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#30463B]/40">
                  <span className="text-[#D0C5AF]/70">Estimated Refund</span>
                  <span className="text-base font-bold text-[#FFE9B0]">
                    ₹{estimatedRefund.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D0C5AF]/70">Refund Method</span>
                  <span className="text-[#FFE9B0] font-semibold uppercase text-[11px]">
                    NUVORA WALLET
                  </span>
                </div>
              </div>
            </div>

            {/* COD Info Card */}
            <div className="luxury-panel p-6 space-y-5 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-[11px]">
                  <Clock size={14} /> Return Window
                </div>
                <p className="text-[#D0C5AF]/75 leading-relaxed">
                  Delivered on{" "}
                  {deliveredDate.toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  . Return window: 24 hours from delivery (until{" "}
                  {lastReturnDate.toLocaleString("en-IN", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  ).
                </p>
              </div>

              <div className="space-y-1 pt-4 border-t border-[#30463B]/40">
                <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-[11px]">
                  <ShieldCheck size={14} /> Refund Details
                </div>
                <p className="text-[#D0C5AF]/75 leading-relaxed">
                  Refund goes back to your{" "}
                  <strong className="text-white">NUVORA WALLET</strong> once the
                  timepiece passes quality inspection.
                </p>
                <p className="text-[11px] text-[#D0C5AF]/60">
                  Timeline: 5–7 business days
                </p>
              </div>

              <div className="space-y-1 pt-4 border-t border-[#30463B]/40">
                <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-[11px]">
                  <MapPin size={14} /> Pickup Address
                </div>
                <p className="text-white font-medium">
                  {order.shippingAddress?.fullName}
                </p>
                <p className="text-[#D0C5AF]/75">
                  {order.shippingAddress?.streetAddress},{" "}
                  {order.shippingAddress?.city}, {order.shippingAddress?.state}{" "}
                  - {order.shippingAddress?.pincode}
                </p>
                <p className="text-[#D0C5AF]/75">
                  Phone: {order.shippingAddress?.phone}
                </p>
              </div>
            </div>

            {/* Submit & Cancel */}
            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-sm text-xs font-semibold uppercase tracking-[0.15em] luxury-btn-gold cursor-pointer disabled:opacity-50"
              >
                {submitting ? "Submitting Request..." : "Submit Return Request"}
              </button>
              <Link
                to={`/orders/${order._id}`}
                className="w-full py-3 rounded-sm text-xs font-semibold uppercase tracking-[0.15em] luxury-btn-outline flex items-center justify-center gap-2"
              >
                <ArrowLeft size={14} /> Cancel
              </Link>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default ReturnRequest;
