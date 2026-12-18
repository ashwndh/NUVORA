import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  X,
  Eye,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const STATUS_OPTIONS = [
  "all",
  "Pending",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
  "Return Requested",
  "Return Approved",
  "Return Rejected",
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
      return "bg-orange-950/60 text-orange-300 border-orange-500/40";
    case "Return Approved":
      return "bg-yellow-950/60 text-yellow-300 border-yellow-500/40";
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

const ORDER_STATUSES = [
  "Pending",
  "Shipped",
  "Out for Delivery",
  "Delivered",
  "Cancelled",
];
const ORDER_FLOW = ["Pending", "Shipped", "Out for Delivery", "Delivered"];

const isOrderStatusDisabled = (currentStatus, targetStatus) => {
  if (currentStatus === "Cancelled") return targetStatus !== "Cancelled";
  if (currentStatus === "Delivered") return targetStatus !== "Delivered";
  if (ORDER_FLOW.includes(currentStatus) && ORDER_FLOW.includes(targetStatus)) {
    return (
      ORDER_FLOW.indexOf(targetStatus) !== ORDER_FLOW.indexOf(currentStatus) + 1
    );
  }
  return false;
};

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [cancelOrderId, setCancelOrderId] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);

  // Filter panel toggle
  const [showFilters, setShowFilters] = useState(false);
  const filterRef = useRef(null);

  // Close filter panel when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setShowFilters(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/orders", {
        params: {
          page,
          limit: 10,
          dateFrom,
          dateTo,
          month: selectedMonth,
          year: selectedYear,
          search: activeSearch,
          status: statusFilter,
          sort: sortBy,
        },
      });
      if (res.data.success) {
        setOrders(res.data.orders || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalOrders(res.data.totalOrders || 0);
      }
    } catch {
      toast.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [
    page,
    activeSearch,
    statusFilter,
    sortBy,
    dateFrom,
    dateTo,
    selectedMonth,
    selectedYear,
  ]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    setActiveSearch(searchInput.trim());
  };

  const handleClearFilters = () => {
    setSearchInput("");
    setActiveSearch("");
    setStatusFilter("all");
    setSortBy("newest");
    setDateFrom("");
    setDateTo("");
    setSelectedMonth("");
    setSelectedYear("");
    setPage(1);
  };

   const updateOrderStatusApi = async (orderId, newStatus, adminNote = "") => {
    setUpdatingId(orderId);
    try {
      const res = await api.patch(`/admin/orders/${orderId}/status`, {
        status: newStatus,
        adminNote,
      });
      if (res.data.success) {
        toast.success(`Status updated to ${newStatus}`);
        setOrders((prev) =>
          prev.map((o) =>
            o._id === orderId ? { ...o, orderStatus: newStatus } : o,
          ),
        );
        return true;
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
    return false;
  };

  const handleQuickStatusChange = async (orderId, newStatus) => {
    if (newStatus === "Cancelled") {
      setCancelOrderId(orderId);
      setCancelReason("");
      setCancelError("");
      return;
    }
    await updateOrderStatusApi(orderId, newStatus);
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim()) {
      setCancelError("Cancellation reason is required");
      return;
    }
    if (cancelReason.trim().length < 5) {
      setCancelError("Reason must be at least 5 characters");
      return;
    }
    const ok = await updateOrderStatusApi(
      cancelOrderId,
      "Cancelled",
      cancelReason.trim(),
    );
    if (ok) {
      setCancelOrderId(null);
      setCancelReason("");
      setCancelError("");
    }
  };

  const hasActiveFilters =
    activeSearch ||
    statusFilter !== "all" ||
    sortBy !== "newest" ||
    dateFrom ||
    dateTo ||
    selectedMonth ||
    selectedYear;

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#30463B]/60 pb-5">
          <div>
            <span className="text-[11px] uppercase tracking-[0.25em] text-[#D4AF37] font-semibold block mb-1">
              CONCIERGE LOGISTICS
            </span>
            <h1 className="text-2xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wide">
              Order Management ({totalOrders})
            </h1>
          </div>
        </div>

        {/* Search Bar + Filter Button */}
        <div className="flex items-center justify-between gap-3">
          {/* Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center gap-2"
          >
            <div className="relative w-64">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="text"
                placeholder="Search by Order ID, customer name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="luxury-input-sm !pl-9 !pr-8 w-full"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setActiveSearch("");
                    setPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="luxury-btn-gold !py-2 !px-5 text-xs cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Filter Toggle Button */}
          <div className="relative" ref={filterRef}>
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={`flex items-center gap-2 px-3 py-2 rounded-sm border text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                hasActiveFilters
                  ? "bg-[#FFE9B0]/15 border-[#FFE9B0]/40 text-[#FFE9B0]"
                  : "bg-[#121C18] border-[#30463B]/60 text-[#D0C5AF]/70 hover:border-[#FFE9B0]/30 hover:text-[#FFE9B0]"
              }`}
            >
              <SlidersHorizontal size={13} />
              Filters
              {hasActiveFilters && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#FFE9B0] ml-0.5" />
              )}
            </button>

            {/* Filter Dropdown Panel */}
            {showFilters && (
              <div className="absolute right-0 top-full mt-2 w-72 luxury-panel p-4 space-y-3 z-50 shadow-2xl">
                <div className="flex items-center justify-between pb-2 border-b border-[#30463B]/40">
                  <span className="text-[10px] uppercase tracking-widest text-[#FFE9B0] font-semibold">
                    Filter Orders
                  </span>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="text-[10px] text-[#D0C5AF]/60 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw size={10} /> Clear all
                    </button>
                  )}
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-[#D0C5AF]/50">
                    Status
                  </label>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value);
                      setPage(1);
                    }}
                    className="luxury-input-sm w-full text-[11px]"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st} className="bg-[#161616]">
                        {st === "all" ? "All Statuses" : st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Sort */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-[#D0C5AF]/50">
                    Sort By
                  </label>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value);
                      setPage(1);
                    }}
                    className="luxury-input-sm w-full text-[11px]"
                  >
                    <option value="newest" className="bg-[#161616]">
                      Newest First
                    </option>
                    <option value="oldest" className="bg-[#161616]">
                      Oldest First
                    </option>
                    <option value="amount_high" className="bg-[#161616]">
                      Amount: High to Low
                    </option>
                    <option value="amount_low" className="bg-[#161616]">
                      Amount: Low to High
                    </option>
                  </select>
                </div>

                {/* Month & Year */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-[#D0C5AF]/50">
                    Month & Year
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={selectedMonth}
                      onChange={(e) => {
                        setSelectedMonth(e.target.value);
                        setPage(1);
                      }}
                      className="luxury-input-sm flex-1 text-[11px]"
                    >
                      <option value="" className="bg-[#161616]">
                        Month
                      </option>
                      {[
                        "Jan",
                        "Feb",
                        "Mar",
                        "Apr",
                        "May",
                        "Jun",
                        "Jul",
                        "Aug",
                        "Sep",
                        "Oct",
                        "Nov",
                        "Dec",
                      ].map((m, i) => (
                        <option key={i} value={i + 1} className="bg-[#161616]">
                          {m}
                        </option>
                      ))}
                    </select>
                    <select
                      value={selectedYear}
                      onChange={(e) => {
                        setSelectedYear(e.target.value);
                        setPage(1);
                      }}
                      className="luxury-input-sm flex-1 text-[11px]"
                    >
                      <option value="" className="bg-[#161616]">
                        Year
                      </option>
                      {[2024, 2025, 2026, 2027].map((y) => (
                        <option key={y} value={y} className="bg-[#161616]">
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Date Range with calendar */}
                <div className="space-y-1">
                  <label className="text-[9px] uppercase tracking-widest text-[#D0C5AF]/50 flex items-center gap-1">
                    <Calendar size={9} /> Date Range
                  </label>
                  <div className="flex flex-col gap-1.5">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] text-[#D0C5AF]/40 uppercase">
                        From
                      </span>
                      <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => {
                          setDateFrom(e.target.value);
                          setPage(1);
                        }}
                        className="luxury-input-sm w-full text-[11px] !pl-10 cursor-pointer"
                      />
                    </div>
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[9px] text-[#D0C5AF]/40 uppercase">
                        To
                      </span>
                      <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => {
                          setDateTo(e.target.value);
                          setPage(1);
                        }}
                        className="luxury-input-sm w-full text-[11px] !pl-10 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Orders Table */}
        <div className="luxury-panel overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/60">
              Loading orders...
            </div>
          ) : orders.length === 0 ? (
            <div className="p-16 text-center space-y-3">
              <ShoppingBag size={40} className="mx-auto text-[#FFE9B0]/30" />
              <p className="text-sm text-[#D0C5AF]">
                No orders found matching your criteria.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#30463B]/60 bg-[#121E19]/60 text-[10px] uppercase tracking-widest text-[#D0C5AF]/70">
                    <th className="py-3.5 px-5">Order ID</th>
                    <th className="py-3.5 px-5">Order Date</th>
                    <th className="py-3.5 px-5">Customer Details</th>
                    <th className="py-3.5 px-5">Items</th>
                    <th className="py-3.5 px-5">Total</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30463B]/30 text-xs">
                  {orders.map((order) => (
                    <tr
                      key={order._id}
                      className="hover:bg-[#172A21]/30 transition-colors"
                    >
                      <td className="py-4 px-5 font-mono font-bold text-[#FFE9B0]">
                        {order.orderId}
                      </td>
                      <td className="py-4 px-5 text-[#D0C5AF]/80 whitespace-nowrap">
                        {new Date(order.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-4 px-5">
                        <div className="font-medium text-white">
                          {order.user?.name || order.shippingAddress?.fullName}
                        </div>
                        <div className="text-[11px] text-[#D0C5AF]/60">
                          {order.user?.email || order.shippingAddress?.phone}
                        </div>
                      </td>
                      <td className="py-4 px-5 text-[#D0C5AF]">
                        {order.items?.reduce((sum, i) => sum + i.quantity, 0)}{" "}
                        unit(s)
                      </td>
                      <td className="py-4 px-5 font-mono font-semibold text-white">
                        ₹{order.totalAmount?.toLocaleString("en-IN")}
                      </td>
                      <td className="py-4 px-5">
                        {ORDER_STATUSES.includes(order.orderStatus) ? (
                          <select
                            value={order.orderStatus}
                            disabled={updatingId === order._id}
                            onChange={(e) =>
                              handleQuickStatusChange(order._id, e.target.value)
                            }
                            className={`text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded-sm border bg-[#141C18] cursor-pointer focus:outline-none w-[160px] ${getStatusBadge(order.orderStatus)}`}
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
                        ) : (
                          <span
                            className={`inline-block text-[11px] uppercase tracking-wider font-semibold px-2.5 py-1 rounded-sm border w-[160px] ${getStatusBadge(order.orderStatus)}`}
                          >
                            {order.orderStatus}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <Link
                          to={`/admin/orders/${order._id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-[#FFE9B0]/10 hover:bg-[#FFE9B0]/20 text-[#FFE9B0] border border-[#FFE9B0]/30 text-[11px] font-semibold uppercase tracking-wider transition-colors"
                        >
                          <Eye size={13} /> View Detail
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2">
            <span className="text-xs text-[#D0C5AF]/70">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="luxury-btn-outline !py-1.5 !px-3 text-xs disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="luxury-btn-outline !py-1.5 !px-3 text-xs disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
                      </div>
          </div>
        )}

        {/* Cancel Order Reason Modal */}
        {cancelOrderId && (
          <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
            <form
              onSubmit={handleConfirmCancel}
              className="luxury-panel w-full max-w-md p-6 space-y-4 border border-[#30463B]"
            >
              <h3 className="text-sm font-heading font-semibold uppercase tracking-wider text-[#FFE9B0]">
                Cancel Order
              </h3>
              <div>
                <label className="luxury-label-sm text-red-400">
                  Cancellation Reason *
                </label>
                <textarea
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => {
                    setCancelReason(e.target.value);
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
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setCancelOrderId(null);
                    setCancelReason("");
                    setCancelError("");
                  }}
                  className="luxury-btn-outline !py-2 !px-4 text-xs cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={updatingId === cancelOrderId}
                  className="luxury-btn-gold !py-2 !px-5 text-xs cursor-pointer"
                >
                  {updatingId === cancelOrderId ? "Cancelling..." : "Confirm Cancel"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminOrders;
