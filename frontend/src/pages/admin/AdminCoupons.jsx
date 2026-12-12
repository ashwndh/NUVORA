import { useState, useEffect } from "react";
import {
  Ticket,
  Plus,
  Trash2,
  Search,
  X,
  ToggleLeft,
  ToggleRight,
  Edit2,
} from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const INITIAL_FORM = {
  code: "",
  description: "",
  type: "percentage",
  value: "",
  minOrder: "",
  maxDiscount: "",
  expiryDate: "",
  usageLimit: "",
};

const AdminCoupons = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const handleOpenEdit = (coupon) => {
    setEditingId(coupon._id);
    setForm({
      code: coupon.code || "",
      description: coupon.description || "",
      type: coupon.type || "percentage",
      value: coupon.value ?? "",
      minOrder: coupon.minOrder ?? "",
      maxDiscount: coupon.maxDiscount ?? "",
      expiryDate: coupon.expiryDate
        ? new Date(coupon.expiryDate).toISOString().slice(0, 10)
        : "",
      usageLimit: coupon.usageLimit ?? "",
    });
    setShowModal(true);
  };
  const fetchCoupons = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/coupons", {
        params: { search, page, limit: 10 },
      });
      if (res.data.success) {
        setCoupons(res.data.coupons || []);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch {
      toast.error("Failed to load coupons");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchCoupons, 350);
    return () => clearTimeout(timer);
  }, [search, page]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const cleanCode = form.code.trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(cleanCode)) {
      return toast.error(
        "Code must be 3–20 alphanumeric characters (no spaces)",
      );
    }
    if (!form.value || Number(form.value) <= 0) {
      return toast.error("Discount value must be greater than 0");
    }
    if (form.type === "percentage" && Number(form.value) > 90) {
      return toast.error("Percentage discount cannot exceed 90%");
    }
    if (
      !form.expiryDate ||
      (!editingId && new Date(form.expiryDate) <= new Date())
    ) {
      return toast.error("Expiry date must be in the future");
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        code: cleanCode,
        value: Number(form.value),
        minOrder: form.minOrder ? Number(form.minOrder) : 0,
        maxDiscount:
          form.type === "percentage" && form.maxDiscount
            ? Number(form.maxDiscount)
            : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      };
      const res = editingId
        ? await api.put(`/admin/coupons/${editingId}`, payload)
        : await api.post("/admin/coupons", payload);
      if (res.data.success) {
        toast.success(res.data.message);
        setShowModal(false);
        setEditingId(null);
        setForm(INITIAL_FORM);
        fetchCoupons();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save coupon");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/admin/coupons/${id}/toggle`);
      if (res.data.success) {
        toast.success(res.data.message);
        setCoupons((prev) =>
          prev.map((c) => (c._id === id ? res.data.coupon : c)),
        );
      }
    } catch {
      toast.error("Failed to update coupon status");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.delete(`/admin/coupons/${deleteTarget._id}`);
      if (res.data.success) {
        toast.success("Coupon deleted");
        setCoupons((prev) => prev.filter((c) => c._id !== deleteTarget._id));
        setDeleteTarget(null);
      }
    } catch {
      toast.error("Failed to delete coupon");
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 mb-1">
              Promotions
            </p>
            <h1 className="text-2xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
              Coupon Management
            </h1>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setForm(INITIAL_FORM);
              setShowModal(true);
            }}

            className="luxury-btn-gold !py-2.5 !px-5 text-xs inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
          >
            <Plus size={15} /> Create Coupon
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search coupon code..."
            className="luxury-input-sm w-full !pl-9 !pr-8 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50 hover:text-white cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Table */}
        <div className="luxury-panel !p-0 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/70">
              Loading coupons...
            </div>
          ) : coupons.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/60">
              No coupons created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#121C18] border-b border-[#30463B]/60 text-[10px] uppercase tracking-widest text-[#D0C5AF]/70">
                    <th className="py-3.5 px-4">Code</th>
                    <th className="py-3.5 px-4">Discount</th>
                    <th className="py-3.5 px-4">Min Order</th>
                    <th className="py-3.5 px-4">Usage</th>
                    <th className="py-3.5 px-4">Expiry</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30463B]/40 text-xs">
                  {coupons.map((c) => {
                    const isExpired = new Date(c.expiryDate) < new Date();
                    return (
                      <tr
                        key={c._id}
                        className="hover:bg-[#172620]/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-[#FFE9B0] tracking-wider">
                            {c.code}
                          </span>
                          {c.description && (
                            <p className="text-[10px] text-[#D0C5AF]/60 mt-0.5">
                              {c.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-white">
                          {c.type === "percentage"
                            ? `${c.value}%${c.maxDiscount ? ` (Max ₹${c.maxDiscount.toLocaleString("en-IN")})` : ""}`
                            : `₹${c.value.toLocaleString("en-IN")} Flat`}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#D0C5AF]">
                          ₹{(c.minOrder || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[#D0C5AF]">
                          {c.usedCount} / {c.usageLimit || "∞"}
                        </td>
                        <td className="py-3.5 px-4 text-[#D0C5AF]/80">
                          {new Date(c.expiryDate).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm border ${
                              isExpired
                                ? "bg-gray-900 text-gray-400 border-gray-700"
                                : c.isActive
                                  ? "bg-emerald-950/60 text-emerald-300 border-emerald-500/40"
                                  : "bg-red-950/60 text-red-300 border-red-500/40"
                            }`}
                          >
                            {isExpired
                              ? "Expired"
                              : c.isActive
                                ? "Active"
                                : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(c)}
                            title="Edit Coupon"
                            className="text-sky-400 hover:text-sky-300 cursor-pointer align-middle"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggle(c._id)}
                            title={c.isActive ? "Deactivate" : "Activate"}
                            className="text-[#FFE9B0] hover:opacity-80 cursor-pointer align-middle"
                          >
                            {c.isActive ? (
                              <ToggleRight size={18} />
                            ) : (
                              <ToggleLeft size={18} />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete Coupon"
                            className="text-red-400 hover:text-red-300 cursor-pointer align-middle"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`w-8 h-8 rounded-sm text-xs font-semibold cursor-pointer transition-all ${
                  p === page
                    ? "bg-[#FFE9B0] text-[#0B1713]"
                    : "bg-[#141414] border border-[#30463B]/50 text-[#D0C5AF]/70 hover:text-white"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-[#30463B]/50 pb-3">
              <h3 className="luxury-modal-title !mb-0 flex items-center gap-2">
                <Ticket size={16} />{" "}
                {editingId ? "Edit Coupon" : "Create Coupon"}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  setEditingId(null);
                  setForm(INITIAL_FORM);
                }}
                className="text-[#D0C5AF]/60 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="luxury-label-sm">Coupon Code *</label>
                <input
                  type="text"
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value.toUpperCase() })
                  }
                  placeholder="e.g. NUVORA15"
                  className="luxury-input-sm w-full font-mono uppercase"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="luxury-label-sm">Discount Type *</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="luxury-input-sm w-full"
                  >
                    <option value="percentage" className="bg-[#0B1713]">
                      Percentage (%)
                    </option>
                    <option value="flat" className="bg-[#0B1713]">
                      Flat (₹)
                    </option>
                  </select>
                </div>
                <div>
                  <label className="luxury-label-sm">
                    {form.type === "percentage"
                      ? "Percentage (%) *"
                      : "Amount (₹) *"}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.value}
                    onChange={(e) =>
                      setForm({ ...form, value: e.target.value })
                    }
                    className="luxury-input-sm w-full"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="luxury-label-sm">Min Order (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.minOrder}
                    onChange={(e) =>
                      setForm({ ...form, minOrder: e.target.value })
                    }
                    placeholder="0"
                    className="luxury-input-sm w-full"
                  />
                </div>
                {form.type === "percentage" ? (
                  <div>
                    <label className="luxury-label-sm">Max Discount (₹)</label>
                    <input
                      type="number"
                      min="1"
                      value={form.maxDiscount}
                      onChange={(e) =>
                        setForm({ ...form, maxDiscount: e.target.value })
                      }
                      placeholder="Optional"
                      className="luxury-input-sm w-full"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="luxury-label-sm">Usage Limit</label>
                    <input
                      type="number"
                      min="1"
                      value={form.usageLimit}
                      onChange={(e) =>
                        setForm({ ...form, usageLimit: e.target.value })
                      }
                      placeholder="Unlimited"
                      className="luxury-input-sm w-full"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="luxury-label-sm">Expiry Date *</label>
                  <input
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) =>
                      setForm({ ...form, expiryDate: e.target.value })
                    }
                    className="luxury-input-sm w-full"
                    required
                  />
                </div>
                {form.type === "percentage" && (
                  <div>
                    <label className="luxury-label-sm">Usage Limit</label>
                    <input
                      type="number"
                      min="1"
                      value={form.usageLimit}
                      onChange={(e) =>
                        setForm({ ...form, usageLimit: e.target.value })
                      }
                      placeholder="Unlimited"
                      className="luxury-input-sm w-full"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="luxury-label-sm">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="e.g. Festive luxury offer"
                  className="luxury-input-sm w-full"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingId(null);
                    setForm(INITIAL_FORM);
                  }}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="luxury-btn-gold cursor-pointer"
                >
                  {submitting
                    ? editingId
                      ? "Saving..."
                      : "Creating..."
                    : editingId
                      ? "Save Changes"
                      : "Create Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center space-y-4">
            <h3 className="luxury-modal-title">Delete Coupon?</h3>
            <p className="text-xs text-[#D0C5AF]/80">
              Are you sure you want to delete{" "}
              <strong className="text-[#FFE9B0] font-mono">
                {deleteTarget.code}
              </strong>
              ?
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="luxury-btn-outline"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-sm text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminCoupons;
