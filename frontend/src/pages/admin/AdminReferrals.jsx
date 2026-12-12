import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Share2,
  CheckCircle2,
  Clock,
  Wallet,
  Settings,
  Download,
  Search,
} from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const AdminReferrals = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalReferrals: 0,
    thisMonthCount: 0,
    successfulReferrals: 0,
    pendingReferrals: 0,
    completionRate: 0,
    totalRewardsPaid: 0,
    rewardPerReferral: 500,
  });
  const [referrals, setReferrals] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [applied, setApplied] = useState({
    search: "",
    status: "all",
    dateFilter: "all",
    page: 1,
  });

  useEffect(() => {
    const fetchReferrals = async () => {
      try {
        setLoading(true);
        const params = new URLSearchParams({
          search: applied.search,
          status: applied.status,
          dateFilter: applied.dateFilter,
          page: applied.page,
          limit: 8,
        });
        const res = await api.get(`/admin/referrals?${params.toString()}`);
        if (res.data?.success) {
          setStats(res.data.stats || {});
          setReferrals(res.data.referrals || []);
          setPagination(
            res.data.pagination || { total: 0, page: 1, totalPages: 1 },
          );
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load referrals");
      } finally {
        setLoading(false);
      }
    };
    fetchReferrals();
  }, [applied]);

  const handleFilter = () => {
    setApplied({ search, status, dateFilter, page: 1 });
  };

  const handleClear = () => {
    setSearch("");
    setStatus("all");
    setDateFilter("all");
    setApplied({ search: "", status: "all", dateFilter: "all", page: 1 });
  };

  const handleExportCSV = () => {
    if (!referrals.length) {
      toast.error("No referral records to export");
      return;
    }
    const headers = [
      "Referral Code",
      "Referrer",
      "Referred User",
      "Date",
      "Status",
      "Reward",
    ];
    const rows = referrals.map((r) => [
      r.referralCode,
      r.referrerName,
      r.referredUserName,
      new Date(r.createdAt).toLocaleDateString("en-IN"),
      r.status,
      r.reward,
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((c) => `"${c}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nuvora-referrals-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV exported");
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-heading tracking-[0.12em] text-[#F5F0E8]">
              Referral Management
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Manage customer referrals, referral codes and rewards.
            </p>
          </div>

          <button
            onClick={() => navigate("/admin/referrals/settings")}
            className="luxury-btn-gold flex items-center gap-2 text-xs font-semibold px-4 py-2.5 self-start sm:self-auto"
          >
            <Settings className="w-4 h-4" />
            REFERRAL SETTINGS
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="luxury-panel p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">
                Total Referrals
              </span>
              <div className="p-2 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#FFE9B0]">
                <Share2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-heading font-semibold text-[#F5F0E8] mt-3">
              {loading ? "..." : stats.totalReferrals}
            </p>
            <p className="text-[11px] text-emerald-400 mt-1.5">
              +{stats.thisMonthCount || 0} this month
            </p>
          </div>

          <div className="luxury-panel p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">
                Successful Referrals
              </span>
              <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-heading font-semibold text-emerald-400 mt-3">
              {loading ? "..." : stats.successfulReferrals}
            </p>
            <p className="text-[11px] text-emerald-400 mt-1.5">
              {stats.completionRate || 0}% completion rate
            </p>
          </div>

          <div className="luxury-panel p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">
                Pending Referrals
              </span>
              <div className="p-2 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#FFE9B0]">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-heading font-semibold text-[#FFE9B0] mt-3">
              {loading ? "..." : stats.pendingReferrals}
            </p>
            <p className="text-[11px] text-[#9CA3AF] mt-1.5">
              Awaiting qualifying purchase
            </p>
          </div>

          <div className="luxury-panel p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#9CA3AF]">
                Total Rewards Paid
              </span>
              <div className="p-2 rounded-lg bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#FFE9B0]">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-heading font-semibold text-[#F5F0E8] mt-3">
              {loading
                ? "..."
                : `₹${Number(stats.totalRewardsPaid || 0).toLocaleString("en-IN")}`}
            </p>
            <p className="text-[11px] text-[#9CA3AF] mt-1.5">
              ₹{stats.rewardPerReferral || 500} per successful referral
            </p>
          </div>
        </div>

        {/* Activity Table Panel */}
        <div className="luxury-panel p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-heading tracking-[0.12em] text-[#F5F0E8] flex items-center gap-2">
                <Share2 className="w-4 h-4 text-[#FFE9B0]" />
                Referral Program Activity
              </h2>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#0B1713] border border-[#30463B] text-[#9CA3AF]">
                {pagination.total} total records
              </span>
            </div>

            <button
              onClick={handleExportCSV}
              className="luxury-btn-outline flex items-center gap-2 text-xs px-3.5 py-2 self-start sm:self-auto"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search referral code or customer..."
                className="luxury-input-sm w-full pl-9"
              />
            </div>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="luxury-input-sm lg:w-44"
            >
              <option value="all">Status: All</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
            </select>

            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="luxury-input-sm lg:w-44"
            >
              <option value="all">Date: All Time</option>
              <option value="this_month">Date: This Month</option>
            </select>

            <div className="flex items-center gap-2">
              <button
                onClick={handleFilter}
                className="luxury-btn-gold text-xs px-4 py-2 font-semibold"
              >
                FILTER
              </button>
              <button
                onClick={handleClear}
                className="luxury-btn-outline text-xs px-4 py-2"
              >
                CLEAR
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#30463B] text-[11px] uppercase tracking-[0.12em] text-[#9CA3AF]">
                  <th className="py-3 px-3">Referral Code</th>
                  <th className="py-3 px-3">Referrer</th>
                  <th className="py-3 px-3">Referred User</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Reward</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30463B]/50 text-xs sm:text-sm">
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="py-10 text-center text-[#9CA3AF]"
                    >
                      Loading referrals...
                    </td>
                  </tr>
                ) : referrals.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="py-10 text-center text-[#9CA3AF]"
                    >
                      No referral records found.
                    </td>
                  </tr>
                ) : (
                  referrals.map((r) => (
                    <tr
                      key={r._id}
                      className="hover:bg-[#172A21]/40 transition-colors"
                    >
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-1 rounded bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#FFE9B0] text-xs font-mono">
                          {r.referralCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-[#F5F0E8]">
                        {r.referrerName}
                      </td>
                      <td className="py-3.5 px-3 text-[#D0C5AF]">
                        {r.referredUserName}
                      </td>
                      <td className="py-3.5 px-3 text-[#9CA3AF]">
                        {new Date(r.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            r.status === "COMPLETED"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                              : "bg-amber-500/10 text-[#FFE9B0] border border-amber-500/30"
                          }`}
                        >
                          ● {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-[#F5F0E8]">
                        ₹{Number(r.reward || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-[#30463B]/60 text-xs text-[#9CA3AF]">
            <span>
              Showing {referrals.length} of {pagination.total} referrals
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={applied.page <= 1}
                onClick={() => setApplied((p) => ({ ...p, page: p.page - 1 }))}
                className="px-3 py-1.5 rounded border border-[#30463B] disabled:opacity-40 hover:border-[#D4AF37]/60"
              >
                Previous
              </button>
              <span className="px-3 py-1.5 rounded bg-[#D4AF37] text-[#0B1713] font-semibold">
                {applied.page}
              </span>
              <button
                disabled={applied.page >= pagination.totalPages}
                onClick={() => setApplied((p) => ({ ...p, page: p.page + 1 }))}
                className="px-3 py-1.5 rounded border border-[#30463B] disabled:opacity-40 hover:border-[#D4AF37]/60"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReferrals;
