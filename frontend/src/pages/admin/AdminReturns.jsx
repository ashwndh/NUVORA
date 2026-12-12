import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Eye,
  RotateCcw,
  X,
  SlidersHorizontal,
  Calendar,
} from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const RETURN_STATUS_FILTERS = [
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

const AdminReturns = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("returns_only");
  const [sortBy, setSortBy] = useState("newest");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReturns, setTotalReturns] = useState(0);
  const [updatingId, setUpdatingId] = useState(null);
  const [rejectModal, setRejectModal] = useState({
    open: false,
    id: null,
    reason: "",
  });
  const [showFilters, setShowFilters] = useState(false);
  const filterRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (filterRef.current && !filterRef.current.contains(e.target)) {
        setShowFilters(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const updateStatusApi = async (returnId, newStatus, adminNote = "") => {
    setUpdatingId(returnId);
    try {
      const res = await api.patch(`/admin/orders/${returnId}/status`, {
        status: newStatus,
        adminNote: adminNote.trim(),
      });
      if (res.data.success) {
        toast.success(`Return status updated to ${newStatus}`);
        setReturns((prev) =>
          prev.map((r) =>
            r._id === returnId ? { ...r, orderStatus: newStatus } : r,
          ),
        );
        setRejectModal({ open: false, id: null, reason: "" });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleQuickStatusChange = (returnId, newStatus) => {
    if (newStatus === "Return Rejected") {
      setRejectModal({ open: true, id: returnId, reason: "" });
      return;
    }
    updateStatusApi(returnId, newStatus);
  };

  const fetchReturns = async () => {
    try {
      setLoading(true);
      const res = await api.get("/admin/orders", {
        params: {
          page,
          limit: 10,
          search: search.trim(),
          status: statusFilter,
          sort: sortBy,
          dateFrom,
          dateTo,
          month: selectedMonth,
          year: selectedYear,
        },
      });
      if (res.data.success) {
        setReturns(res.data.orders || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalReturns(res.data.totalOrders || 0);
      }
    } catch {
      toast.error("Failed to load return requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReturns();
    }, 300);
    return () => clearTimeout(timer);
  }, [
    page,
    search,
    statusFilter,
    sortBy,
    dateFrom,
    dateTo,
    selectedMonth,
    selectedYear,
  ]);

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("returns_only");
    setSortBy("newest");
    setDateFrom("");
    setDateTo("");
    setSelectedMonth("");
    setSelectedYear("");
    setPage(1);
  };

  const hasActiveFilters =
    search ||
    statusFilter !== "returns_only" ||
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
              Returns ({totalReturns})
            </h1>
          </div>
        </div>

        {/* Search Bar + Filter Button */}
        <div className="flex items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-64">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Order ID or Customer..."
              className="luxury-input-sm !pl-9 !pr-8 w-full"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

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
                    Filter Returns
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
                    <option value="returns_only" className="bg-[#161616]">
                      All Returns
                    </option>
                    {RETURN_STATUS_FILTERS.map((st) => (
                      <option key={st} value={st} className="bg-[#161616]">
                        {st}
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

                {/* Date Range */}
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

        {/* Returns Table */}
        <div className="luxury-panel overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/70">
              Loading return requests...
            </div>
          ) : returns.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <RotateCcw size={32} className="mx-auto text-[#FFE9B0]/30" />
              <p className="text-sm text-white font-medium">
                No Return Requests Found
              </p>
              <p className="text-xs text-[#D0C5AF]/60">
                Customer return requests will appear here once submitted.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#30463B]/60 text-[10px] uppercase tracking-wider text-[#D0C5AF]/70 bg-[#121C18]">
                    <th className="py-3.5 px-4">Order ID</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Return Reason</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30463B]/30 text-xs">
                  {returns.map((ret) => (
                    <tr
                      key={ret._id}
                      className="hover:bg-[#192620]/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#FFE9B0]">
                        #{ret.orderId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-white font-medium">
                          {ret.user?.name ||
                            ret.shippingAddress?.fullName ||
                            "Customer"}
                        </p>
                        <p className="text-[11px] text-[#D0C5AF]/60">
                          {ret.user?.email}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-[#D0C5AF]/80 whitespace-nowrap">
                        {new Date(
                          ret.updatedAt || ret.createdAt,
                        ).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <p
                          className="text-white truncate"
                          title={ret.returnReason}
                        >
                          {ret.returnReason || "No reason provided"}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                        ₹
                        {(ret.orderStatus === "Refunded" &&
                        ret.totalAmount === 0 &&
                        ret.refundedAmount > 0
                          ? ret.refundedAmount
                          : ret.totalAmount
                        )?.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <select
                          value={ret.orderStatus}
                          disabled={updatingId === ret._id}
                          onChange={(e) =>
                            handleQuickStatusChange(ret._id, e.target.value)
                          }
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-sm border bg-[#141C18] cursor-pointer focus:outline-none w-[180px] ${getStatusBadgeStyle(ret.orderStatus)}`}
                        >
                          {RETURN_STATUS_FILTERS.map((st) => {
                            const isDisabled = isReturnStatusDisabled(
                              ret.orderStatus,
                              st,
                            );
                            return (
                              <option
                                key={st}
                                value={st}
                                disabled={isDisabled}
                                title={
                                  isDisabled
                                    ? `Cannot revert from ${ret.orderStatus} to ${st}`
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
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/admin/returns/${ret._id}`}
                          className="inline-flex items-center justify-center p-2 rounded-sm bg-[#1C2822] hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#0B1713] border border-[#30463B] transition-colors"
                        >
                          <Eye size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-[#30463B]/40 flex items-center justify-between text-xs text-[#D0C5AF]/70">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="luxury-btn-outline !py-1.5 !px-3 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="luxury-btn-outline !py-1.5 !px-3 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Rejection Reason Modal */}
      {rejectModal.open && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md w-full space-y-4">
            <h3 className="luxury-modal-title">Reject Return Request</h3>
            <p className="text-xs text-[#D0C5AF]/75">
              Please provide a mandatory reason for rejecting this return (min 5
              characters).
            </p>
            <textarea
              rows={3}
              value={rejectModal.reason}
              onChange={(e) =>
                setRejectModal((prev) => ({ ...prev, reason: e.target.value }))
              }
              placeholder="Enter rejection reason..."
              className="luxury-input-sm w-full resize-none"
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  setRejectModal({ open: false, id: null, reason: "" })
                }
                className="luxury-btn-outline cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingId === rejectModal.id}
                onClick={() => {
                  if (
                    !rejectModal.reason.trim() ||
                    rejectModal.reason.trim().length < 5
                  ) {
                    toast.error(
                      "Rejection reason must be at least 5 characters",
                    );
                    return;
                  }
                  updateStatusApi(
                    rejectModal.id,
                    "Return Rejected",
                    rejectModal.reason,
                  );
                }}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm bg-red-600/80 hover:bg-red-600 text-white border border-red-500/40 cursor-pointer"
              >
                {updatingId === rejectModal.id ? "Saving..." : "Confirm Reject"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminReturns;
