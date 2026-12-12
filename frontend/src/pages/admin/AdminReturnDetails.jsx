import { useState, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Watch,
  User,
  Mail,
  Phone,
  Banknote,
  CheckCircle2,
  AlertTriangle,
  Clock,
} from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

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

const getStatusBadgeStyle = (status) => {
  switch (status) {
    case "Return Requested":
      return "bg-orange-950/60 text-orange-300 border-orange-500/40";
    case "Return Approved":
      return "bg-yellow-950/60 text-yellow-300 border-yellow-500/40";
    case "Return Rejected":
      return "bg-red-950/80 text-red-400 border-red-600/60";
    case "Return in Transit":
      return "bg-yellow-950/60 text-yellow-300 border-yellow-500/40";
    case "Returned":
      return "bg-lime-950/60 text-lime-300 border-lime-500/40";
    case "Refund Processing":
      return "bg-teal-950/60 text-teal-300 border-teal-500/40";
    case "Refunded":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/40";
    default:
      return "bg-white/10 text-gray-300 border-white/20";
  }
};

const AdminReturnDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState("Return Requested");
  const [adminNote, setAdminNote] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchReturnOrder = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/admin/orders/${id}`);
        if (res.data.success) {
          setOrder(res.data.order);
          if (RETURN_STATUSES.includes(res.data.order.orderStatus)) {
            setSelectedStatus(res.data.order.orderStatus);
          }
        }
      } catch {
        toast.error("Return request not found");
        navigate("/admin/returns");
      } finally {
        setLoading(false);
      }
    };
    fetchReturnOrder();
  }, [id, navigate]);

  const handleUpdateReturnStatus = async (e) => {
    e.preventDefault();
    if (
      selectedStatus === "Return Rejected" &&
      (!adminNote.trim() || adminNote.trim().length < 5)
    ) {
      toast.error("Rejection reason is mandatory (minimum 5 characters)");
      return;
    }

    setUpdating(true);
    try {
      const res = await api.patch(`/admin/orders/${id}/status`, {
        status: selectedStatus,
        adminNote: adminNote.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        setAdminNote("");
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
          Loading return details...
        </div>
      </AdminLayout>
    );
  }

  if (!order) return null;

  const IN_PROGRESS_RETURN_STATUSES = [
    "Return Requested",
    "Return Approved",
    "Return in Transit",
    "Returned",
    "Refund Processing",
  ];
  const pendingReturnItems =
    order.items?.filter((i) =>
      IN_PROGRESS_RETURN_STATUSES.includes(i.itemStatus),
    ) || [];
  const refundedReturnItems =
    order.items?.filter((i) => i.itemStatus === "Refunded") || [];
  const returnedItems =
    pendingReturnItems.length > 0
      ? pendingReturnItems
      : refundedReturnItems.length > 0
        ? refundedReturnItems
        : order.items?.filter((i) => i.itemStatus === "Return Rejected") || [];

  const unrefundedSubtotal = (order.items || [])
    .filter((i) => !["Cancelled", "Refunded"].includes(i.itemStatus))
    .reduce((sum, i) => sum + i.price * i.quantity, 0);
  const returnedSubtotal = returnedItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0,
  );

  let returnRefundAmount = 0;
  if (pendingReturnItems.length > 0) {
    const remainingSubtotal = Math.max(
      0,
      unrefundedSubtotal - returnedSubtotal,
    );
    if (remainingSubtotal === 0) {
      returnRefundAmount = order.totalAmount || 0;
    } else {
      const remainingTax = Math.round(remainingSubtotal * 0.18);
      const remainingCoupon =
        (order.couponDiscount || 0) > 0 && unrefundedSubtotal > 0
          ? Math.min(
              remainingSubtotal + remainingTax,
              Math.round(
                ((order.couponDiscount || 0) * remainingSubtotal) /
                  unrefundedSubtotal,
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
      returnRefundAmount = Math.max(
        0,
        (order.totalAmount || 0) - remainingTotal,
      );
    }
  } else if (refundedReturnItems.length > 0) {
    returnRefundAmount =
      order.refundedAmount > 0
        ? order.refundedAmount
        : Math.round(returnedSubtotal * 1.18);
  }
  const returnGstAmount = Math.max(0, returnRefundAmount - returnedSubtotal);

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Top Breadcrumb & Back */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 mb-1">
              Returns &gt; Return Details
            </p>
            <h1 className="text-2xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
              Return Details
            </h1>
          </div>
          <Link
            to="/admin/returns"
            className="luxury-btn-outline !py-2 !px-4 text-xs inline-flex items-center gap-2 self-start"
          >
            <ArrowLeft size={14} /> Back to Returns
          </Link>
        </div>

        {/* Summary Header Card */}
        <div className="luxury-panel p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60">
                Order ID
              </p>
              <p className="text-lg font-mono font-bold text-[#FFE9B0]">
                #{order.orderId}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60">
                Return Date
              </p>
              <p className="text-xs text-white mt-0.5">
                {new Date(
                  order.updatedAt || order.createdAt,
                ).toLocaleDateString("en-IN", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60">
                Return Status
              </p>
              <span className="inline-block mt-1 text-[10px] uppercase tracking-wider font-bold px-3 py-1 rounded-full bg-[#FFE9B0]/15 text-[#FFE9B0] border border-[#FFE9B0]/40">
                {order.orderStatus}
              </span>
            </div>
          </div>

          <div className="md:text-right">
            <p className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60">
              Refund Amount
            </p>
            <p className="text-2xl font-bold text-[#FFE9B0]">
              ₹{returnRefundAmount?.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Main 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-7 space-y-6">
            {/* Return Items */}
            <div className="luxury-panel p-6 space-y-4">
              <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/40">
                Return Item(s)
              </h2>

              <div className="space-y-3">
                {returnedItems.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between gap-4 p-3.5 rounded-sm bg-[#121C18] border border-[#30463B]/40"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-16 h-16 rounded-sm bg-black overflow-hidden shrink-0 border border-[#30463B]/40">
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
                        <p className="text-sm font-medium text-white">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-[#D0C5AF]/70 mt-0.5">
                          Brand: {item.brand || "NUVORA"}{" "}
                          {item.color ? `• Color: ${item.color}` : ""}
                        </p>
                        <p className="text-[11px] text-[#D0C5AF]/70">
                          Qty: {item.quantity}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#FFE9B0]">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#30463B]/40 space-y-2 text-xs">
                <div className="flex justify-between items-center text-[#D0C5AF]/70">
                  <span>Items Subtotal</span>
                  <span className="text-white font-mono">
                    ₹{returnedSubtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[#D0C5AF]/70">
                  <span>GST (18%)</span>
                  <span className="text-white font-mono">
                    ₹{returnGstAmount.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="pt-2 border-t border-[#30463B]/40 flex justify-between items-center">
                  <span className="text-[#D0C5AF]/70 uppercase tracking-wider">
                    Total Return Amount
                  </span>
                  <span className="text-base font-bold text-[#FFE9B0]">
                    ₹{returnRefundAmount?.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            {/* Return Reason */}
            <div className="luxury-panel p-6 space-y-3">
              <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/40">
                Return Reason
              </h2>
              <div className="p-4 rounded-sm bg-amber-950/20 border border-amber-500/30 space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
                  Customer Message
                </p>
                <p className="text-sm text-white italic">
                  "{order.returnReason || "No reason provided"}"
                </p>
              </div>

              {order.returnAdminNote && (
                <div className="p-4 rounded-sm bg-red-950/30 border border-red-500/40 flex items-start gap-2.5">
                  <AlertTriangle
                    size={16}
                    className="text-red-400 shrink-0 mt-0.5"
                  />
                  <div className="text-xs">
                    <p className="text-red-300 font-semibold uppercase tracking-wider">
                      Admin Rejection Reason:
                    </p>
                    <p className="text-white mt-0.5">{order.returnAdminNote}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Customer Information */}
            <div className="luxury-panel p-6 space-y-4">
              <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/40">
                Customer Information
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="flex items-center gap-2.5">
                  <User size={15} className="text-[#FFE9B0]" />
                  <div>
                    <p className="text-[10px] uppercase text-[#D0C5AF]/60">
                      Name
                    </p>
                    <p className="text-white font-medium">
                      {order.user?.name || order.shippingAddress?.fullName}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail size={15} className="text-[#FFE9B0]" />
                  <div>
                    <p className="text-[10px] uppercase text-[#D0C5AF]/60">
                      Email
                    </p>
                    <p className="text-white font-medium">
                      {order.user?.email || "N/A"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone size={15} className="text-[#FFE9B0]" />
                  <div>
                    <p className="text-[10px] uppercase text-[#D0C5AF]/60">
                      Phone
                    </p>
                    <p className="text-white font-medium">
                      {order.shippingAddress?.phone ||
                        order.user?.phone ||
                        "N/A"}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-[#D0C5AF]/60">
                    Original Order
                  </p>
                  <Link
                    to={`/admin/orders/${order._id}`}
                    className="text-[#FFE9B0] font-mono font-semibold hover:underline"
                  >
                    #{order.orderId}
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN */}
          <div className="lg:col-span-5 space-y-6">
            {/* Manage Return Status */}
            <form
              onSubmit={handleUpdateReturnStatus}
              className="luxury-panel p-6 space-y-4"
            >
              <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-[#FFE9B0] pb-3 border-b border-[#30463B]/40">
                Manage Return
              </h2>

              <div>
                <label className="luxury-label-sm">Current Status</label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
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

              {selectedStatus === "Return Rejected" && (
                <div>
                  <label className="luxury-label-sm">
                    Rejection Reason (Mandatory) *
                  </label>
                  <textarea
                    rows={3}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Explain why this return request is being rejected (min 5 chars)..."
                    className={`luxury-input-sm w-full resize-none ${
                      !adminNote.trim() ? "border-red-500/60" : ""
                    }`}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={updating}
                className="luxury-btn-gold w-full py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle2 size={14} />
                <span>{updating ? "Updating..." : "Update Status"}</span>
              </button>
            </form>

            {/* Refund Information */}
            <div className="luxury-panel p-6 space-y-3 text-xs">
              <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/40 flex items-center gap-2">
                <Banknote size={15} className="text-[#FFE9B0]" /> Refund
                Information
              </h2>
              <div className="flex justify-between">
                <span className="text-[#D0C5AF]/70">Refund Amount</span>
                <span className="font-bold text-[#FFE9B0]">
                  ₹{returnRefundAmount?.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#D0C5AF]/70">Payment Method</span>
                <span className="text-white">{order.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#D0C5AF]/70">
                  Refund / Payment Status
                </span>
                <span className="text-white font-semibold">
                  {order.paymentStatus}
                </span>
              </div>
            </div>

            {/* Return Timeline */}
            <div className="luxury-panel p-6 space-y-4">
              <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/40 flex items-center gap-2">
                <Clock size={15} className="text-[#FFE9B0]" /> Return Timeline
              </h2>
              <div className="relative">
                {order.statusHistory
                  ?.slice()
                  .reverse()
                  .map((entry, idx, arr) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 text-xs relative"
                    >
                      {/* Vertical connecting line */}
                      {idx < arr.length - 1 && (
                        <div className="absolute left-[4px] top-4 bottom-0 w-px bg-[#30463B]" />
                      )}
                      {/* Dot — gold for latest, green for past */}
                      <div
                        className={`w-2.5 h-2.5 rounded-full mt-1 shrink-0 z-10 ring-2 ${
                          idx === 0
                            ? "bg-[#FFE9B0] ring-[#FFE9B0]/30"
                            : "bg-[#30463B] ring-[#30463B]/30"
                        }`}
                      />
                      <div className="pb-5">
                        <p
                          className={`font-semibold ${idx === 0 ? "text-[#FFE9B0]" : "text-white"}`}
                        >
                          {entry.status}
                        </p>
                        {entry.note && (
                          <p className="text-[#D0C5AF]/70 mt-0.5">
                            {entry.note}
                          </p>
                        )}
                        <p className="text-[10px] text-[#D0C5AF]/50 mt-0.5">
                          {new Date(entry.updatedAt).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReturnDetails;
