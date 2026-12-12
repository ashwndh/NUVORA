import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import AdminLayout from "./AdminLayout";

const AdminUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalUsers: 0,
    limit: 8,
  });

  // Confirmation Modal States
  const [selectedUser, setSelectedUser] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const navigate = useNavigate();

  // 1. Fetch Users with search & pagination (sorted latest first from backend)
  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await api.get(
        `/admin/users?page=${page}&limit=8&search=${encodeURIComponent(search)}`,
      );
      if (response.data.success) {
        setUsers(response.data.users);
        setPagination(response.data.pagination);
      }
    } catch (error) {
      if (error.response?.status === 403 || error.response?.status === 401) {
        toast.error("You are not authorized to access this page");
        navigate("/login");
      } else {
        toast.error("Failed to load users");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page]);

  // Search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  // Search clear/cancel button
  const handleClearSearch = () => {
    setSearch("");
    setPage(1);
    api.get("/admin/users?page=1&limit=8&search=").then((res) => {
      if (res.data.success) {
        setUsers(res.data.users);
        setPagination(res.data.pagination);
      }
    });
  };

  // Open confirmation modal for Block/Unblock
  const openConfirmModal = (targetUser) => {
    setSelectedUser(targetUser);
    setShowConfirmModal(true);
  };

  // Toggle Block status after confirmation
  const handleToggleBlock = async () => {
    if (!selectedUser) return;
    setActionLoading(true);

    try {
      const response = await api.patch(
        `/admin/users/${selectedUser._id}/block`,
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setShowConfirmModal(false);
        setSelectedUser(null);
        fetchUsers();
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update user status",
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl w-full mx-auto space-y-6">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase flex items-center gap-3">
              <Users className="text-[#FFE9B0]" size={28} />
              USER MANAGEMENT
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Total registered users:{" "}
              <span className="text-[#FFE9B0] font-semibold">
                {pagination.totalUsers}
              </span>
            </p>
          </div>

          {/* Search Bar with Clear Button */}
          <form
            onSubmit={handleSearchSubmit}
            className="w-full md:w-80 relative flex items-center"
          >
            <div className="relative w-full">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone..."
                className="w-full bg-[#161616] text-[#E5E2E1] pl-10 pr-10 py-2.5 text-xs rounded-sm border border-[#30463B] focus:border-[#FFE9B0] focus:outline-none placeholder:text-gray-600"
              />
              {search && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  title="Clear Search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0] p-0.5"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="ml-2 bg-[#FFE9B0] hover:bg-[#ebd59f] text-[#131313] px-3.5 py-2.5 rounded-sm text-xs font-semibold uppercase tracking-wider shrink-0"
            >
              Search
            </button>
          </form>
        </div>

        {/* Users Table */}
        <div className="admin-table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="admin-table-head">
                <tr>
                  <th className="py-4 px-6">Customer</th>
                  <th className="py-4 px-6">Phone</th>
                  <th className="py-4 px-6">Joined Date (Latest First)</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30463B]/30">
                {loading ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="py-12 text-center text-[#D0C5AF]/60"
                    >
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td
                      colSpan="5"
                      className="py-12 text-center text-[#D0C5AF]/60"
                    >
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr
                      key={u._id}
                      className="hover:bg-[#1C2822]/40 transition-colors"
                    >
                      {/* Customer Info */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-[#1C1B1B] border border-[#FFE9B0]/30 flex items-center justify-center text-[#FFE9B0] font-heading font-semibold text-xs overflow-hidden shrink-0">
                            {u.profileImage ? (
                              <img
                                src={u.profileImage}
                                alt={u.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              u.name?.charAt(0).toUpperCase() || "U"
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-[#E5E2E1]">
                              {u.name}
                            </div>
                            <div className="text-[11px] text-[#D0C5AF]/60">
                              {u.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="py-4 px-6 text-[#D0C5AF]/80 font-mono">
                        {u.phone || "—"}
                      </td>

                      {/* Joined Date */}
                      <td className="py-4 px-6 text-[#D0C5AF]/80">
                        {new Date(u.createdAt).toLocaleDateString("en-IN", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                            u.isBlocked
                              ? "bg-red-500/10 text-red-400 border-red-500/30"
                              : "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              u.isBlocked ? "bg-red-400" : "bg-emerald-400"
                            }`}
                          />
                          {u.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>

                      {/* Action Button */}
                      <td className="py-4 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => openConfirmModal(u)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-semibold uppercase tracking-wider transition-all border ${
                            u.isBlocked
                              ? "border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10"
                              : "border-red-500/40 text-red-300 hover:bg-red-500/10"
                          }`}
                        >
                          {u.isBlocked ? (
                            <>
                              <ShieldCheck size={14} /> Unblock
                            </>
                          ) : (
                            <>
                              <ShieldAlert size={14} /> Block
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Backend Pagination */}
          {pagination.totalUsers > 0 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-[#30463B]/50 bg-[#161616]">
              <span className="text-xs text-[#D0C5AF]/60">
                Page{" "}
                <span className="text-[#FFE9B0] font-semibold">
                  {pagination.currentPage}
                </span>{" "}
                of{" "}
                <span className="text-[#FFE9B0] font-semibold">
                  {pagination.totalPages}
                </span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  className="p-1.5 rounded border border-[#30463B] text-[#D0C5AF] hover:text-[#FFE9B0] hover:border-[#FFE9B0] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 rounded border border-[#30463B] text-[#D0C5AF] hover:text-[#FFE9B0] hover:border-[#FFE9B0] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Block / Unblock Confirmation Modal */}
        {showConfirmModal && selectedUser && (
          <div className="luxury-modal-backdrop">
            <div className="luxury-modal-box max-w-sm text-center">
              <div
                className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 border ${
                  selectedUser.isBlocked
                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                    : "bg-red-500/10 text-red-400 border-red-500/20"
                }`}
              >
                <AlertTriangle size={24} />
              </div>

              <h3 className="luxury-modal-title">
                {selectedUser.isBlocked
                  ? "Unblock Customer?"
                  : "Block Customer?"}
              </h3>

              <p className="text-xs text-[#D0C5AF]/80 mb-6">
                Are you sure you want to{" "}
                {selectedUser.isBlocked ? "unblock" : "block"}{" "}
                <strong className="text-[#FFE9B0]">{selectedUser.name}</strong>?
                {!selectedUser.isBlocked &&
                  " They will immediately be barred from signing in and making purchases."}
              </p>

              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setShowConfirmModal(false)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleToggleBlock}
                  className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm border ${
                    selectedUser.isBlocked
                      ? "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40"
                      : "bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/40"
                  }`}
                >
                  {actionLoading
                    ? "Updating..."
                    : selectedUser.isBlocked
                      ? "Confirm Unblock"
                      : "Confirm Block"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminUsers;
