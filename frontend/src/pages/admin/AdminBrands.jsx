import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Award,
  X,
  Plus,
  Edit2,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import AdminLayout from "./AdminLayout";

const AdminBrands = () => {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalBrands: 0,
    limit: 8,
  });

  // Add / Edit Modal States
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBrand, setEditingBrand] = useState(null);
  const [formData, setFormData] = useState({ name: "", description: "" });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Soft Delete / Status Toggle Modal States
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const navigate = useNavigate();

  // 1. Fetch Brands from Backend
  const fetchBrands = async (targetPage = page, searchQuery = search) => {
    setLoading(true);
    try {
      const response = await api.get(
        `/admin/brands?page=${targetPage}&limit=8&search=${encodeURIComponent(searchQuery)}`,
      );
      if (response.data.success) {
        setBrands(response.data.brands);
        setPagination({
          totalPages: response.data.totalPages,
          totalBrands: response.data.totalBrands,
          limit: response.data.limit,
        });
      }
    } catch (error) {
      if (error.response?.status === 403 || error.response?.status === 401) {
        toast.error("You are not authorized to access this page");
        navigate("/login");
      } else {
        toast.error(error.response?.data?.message || "Failed to load brands");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrands(page, search);
  }, [page]);

  // 2. Search Handler
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchBrands(1, search);
  };

  // 3. Clear Search
  const handleClearSearch = () => {
    setSearch("");
    setPage(1);
    fetchBrands(1, "");
  };

  // 4. Form Validation
  const validateForm = () => {
    const errors = {};
    const cleanName = formData.name ? formData.name.trim() : "";

    if (!cleanName) {
      errors.name = "Brand name is required";
    } else if (cleanName.length < 2) {
      errors.name = "Brand name must be at least 2 characters long";
    } else if (cleanName.length > 50) {
      errors.name = "Brand name cannot exceed 50 characters";
    } else if (!/[a-zA-Z]/.test(cleanName)) {
      errors.name =
        "Brand name must contain letters (cannot be only numbers or symbols)";
    }

    if (formData.description && formData.description.length > 300) {
      errors.description = "Description cannot exceed 300 characters";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Open Add Modal
  const openAddModal = () => {
    setFormData({ name: "", description: "" });
    setFormErrors({});
    setShowAddModal(true);
  };

  // Open Edit Modal
  const openEditModal = (brand) => {
    setEditingBrand(brand);
    setFormData({
      name: brand.name,
      description: brand.description || "",
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // Submit Add Brand
  const handleAddSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const response = await api.post("/admin/brands", {
        name: formData.name.trim(),
        description: formData.description.trim(),
      });
      if (response.data.success) {
        toast.success("Brand added successfully");
        setShowAddModal(false);
        fetchBrands(1, search);
      }
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to add brand";
      setFormErrors((prev) => ({ ...prev, name: msg }));
    } finally {
      setSubmitting(false);
    }
  };

  // Submit Edit Brand
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const response = await api.put(`/admin/brands/${editingBrand._id}`, {
        name: formData.name.trim(),
        description: formData.description.trim(),
      });
      if (response.data.success) {
        toast.success("Brand updated successfully");
        setShowEditModal(false);
        fetchBrands(page, search);
      }
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to update brand";
      setFormErrors((prev) => ({ ...prev, name: msg }));
    } finally {
      setSubmitting(false);
    }
  };

  // Open Toggle Status Modal
  const openConfirmModal = (brand) => {
    setSelectedBrand(brand);
    setShowConfirmModal(true);
  };

  // Confirm Toggle Status (Soft Delete / Restore)
  const handleToggleStatus = async () => {
    if (!selectedBrand) return;
    setActionLoading(true);
    try {
      const response = await api.patch(
        `/admin/brands/${selectedBrand._id}/toggle-status`,
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setShowConfirmModal(false);
        fetchBrands(page, search);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update brand status",
      );
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#30463B]/60">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#D0C5AF]/70 mb-1">
              <Award size={14} className="text-[#FFE9B0]" />
              <span>Catalog Foundations</span>
            </div>
            <h1 className="text-2xl font-heading font-medium uppercase tracking-wider text-white">
              Brand Management
            </h1>
          </div>

          <button onClick={openAddModal} className="luxury-btn-gold">
            <Plus size={16} />
            <span>Add Brand</span>
          </button>
        </div>

        {/* Search Bar Bar */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-stretch sm:items-center">
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex-1 max-w-md flex items-center"
          >
            <input
              type="text"
              placeholder="Search brands by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="luxury-input-sm !pr-20"
            />
            {search && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-12 text-gray-400 hover:text-white p-1"
                title="Clear"
              >
                <X size={14} />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 luxury-btn-accent !py-1 !px-2.5 text-[11px]"
            >
              Search
            </button>
          </form>

          <div className="text-xs text-[#D0C5AF]/70">
            Total Brands:{" "}
            <span className="text-[#FFE9B0] font-semibold">
              {pagination.totalBrands}
            </span>
          </div>
        </div>

        {/* Brands Table */}
        <div className="admin-table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="admin-table-head">
                  <th className="py-3.5 px-4 font-semibold text-[11px]">
                    BRAND NAME
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[11px] text-center">
                    PRODUCTS
                  </th>{" "}
                  <th className="py-3.5 px-4 font-semibold text-[11px] text-center">
                    STATUS
                  </th>
                  <th className="py-3.5 px-4 font-semibold text-[11px] text-right">
                    ACTIONS
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30463B]/40">
                {loading ? (
                  <tr>
                    <td colSpan="4" className="py-12 text-center text-gray-400">
                      Loading horological brands...
                    </td>
                  </tr>
                ) : brands.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-12 text-center text-gray-400">
                      No brands found. Click &quot;Add Brand&quot; to register
                      one.
                    </td>
                  </tr>
                ) : (
                  brands.map((brand) => (
                    <tr
                      key={brand._id}
                      className="hover:bg-[#1C1B1B]/60 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-medium text-[#E5E2E1] uppercase tracking-wider">
                        {brand.name}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFE9B0]/10 text-[#FFE9B0] border border-[#FFE9B0]/30">
                          {brand.productCount || 0}{" "}
                          {brand.productCount === 1 ? "Product" : "Products"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {brand.isDeleted ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-red-950/80 text-red-300 border border-red-500/40">
                            Unlisted
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-emerald-950/80 text-emerald-300 border border-emerald-500/40">
                            Listed
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => openEditModal(brand)}
                          className="p-1.5 text-gray-400 hover:text-[#FFE9B0] transition-colors"
                          title="Edit Brand"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => openConfirmModal(brand)}
                          className={`p-1.5 transition-colors ${
                            brand.isDeleted
                              ? "text-emerald-400 hover:text-emerald-300"
                              : "text-gray-400 hover:text-red-400"
                          }`}
                          title={
                            brand.isDeleted ? "Restore Brand" : "Unlist Brand"
                          }
                        >
                          {brand.isDeleted ? (
                            <RotateCcw size={15} />
                          ) : (
                            <Trash2 size={15} />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && pagination.totalBrands > 0 && (
            <div className="p-4 border-t border-[#30463B]/40 flex items-center justify-between text-xs">
              <button
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="luxury-btn-outline !py-1.5 !px-3 disabled:opacity-30"
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>

              <span className="text-[#D0C5AF]/80">
                Page <strong className="text-white">{page}</strong> of{" "}
                <strong className="text-white">{pagination.totalPages}</strong>
              </span>

              <button
                disabled={page === pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
                className="luxury-btn-outline !py-1.5 !px-3 disabled:opacity-30"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ================= ADD BRAND MODAL ================= */}
      {showAddModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box">
            <h3 className="luxury-modal-title">REGISTER NEW BRAND</h3>
            <form onSubmit={handleAddSubmit} className="space-y-4">
              <div>
                <label className="luxury-label-sm">
                  Brand Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g. ROLEX, PATEK PHILIPPE, OMEGA"
                  className={`luxury-input-sm ${formErrors.name ? "border-red-500" : ""}`}
                />
                <div className="flex justify-between items-center mt-1">
                  {formErrors.name ? (
                    <span className="text-red-400 font-medium text-xs">
                      {formErrors.name}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="text-[10px] text-gray-500">
                    {formData.name.length}/50
                  </span>
                </div>
              </div>

              <div>
                <label className="luxury-label-sm">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Brief heritage or horology profile of the brand..."
                  className={`luxury-input-sm ${formErrors.description ? "border-red-500" : ""}`}
                />
                <div className="flex justify-between items-center mt-1">
                  {formErrors.description ? (
                    <span className="text-red-400 font-medium text-xs">
                      {formErrors.description}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="text-[10px] text-gray-500">
                    {formData.description.length}/300
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="luxury-btn-gold"
                >
                  {submitting ? "Registering..." : "Save Brand"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= EDIT BRAND MODAL ================= */}
      {showEditModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box">
            <h3 className="luxury-modal-title">EDIT BRAND</h3>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="luxury-label-sm">
                  Brand Name <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  maxLength={50}
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className={`luxury-input-sm ${formErrors.name ? "border-red-500" : ""}`}
                />
                <div className="flex justify-between items-center mt-1">
                  {formErrors.name ? (
                    <span className="text-red-400 font-medium text-xs">
                      {formErrors.name}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="text-[10px] text-gray-500">
                    {formData.name.length}/50
                  </span>
                </div>
              </div>

              <div>
                <label className="luxury-label-sm">
                  Description (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={300}
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className={`luxury-input-sm ${formErrors.description ? "border-red-500" : ""}`}
                />
                <div className="flex justify-between items-center mt-1">
                  {formErrors.description ? (
                    <span className="text-red-400 font-medium text-xs">
                      {formErrors.description}
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="text-[10px] text-gray-500">
                    {formData.description.length}/300
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="luxury-btn-gold"
                >
                  {submitting ? "Updating..." : "Update Brand"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= SOFT DELETE CONFIRM MODAL ================= */}
      {showConfirmModal && selectedBrand && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md text-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto mb-4">
              <AlertTriangle size={24} />
            </div>
            <h3 className="luxury-modal-title !mb-2">
              {selectedBrand.isDeleted ? "RESTORE BRAND" : "UNLIST BRAND"}
            </h3>
            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              Are you sure you want to{" "}
              {selectedBrand.isDeleted ? "restore" : "soft-delete"}{" "}
              <strong className="text-white">
                &quot;{selectedBrand.name}&quot;
              </strong>
              ?
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="luxury-btn-outline"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleToggleStatus}
                className={
                  selectedBrand.isDeleted
                    ? "luxury-btn-gold"
                    : "bg-red-500/80 hover:bg-red-600 text-white px-5 py-2.5 rounded-sm text-xs font-semibold uppercase tracking-wider transition-colors"
                }
              >
                {actionLoading
                  ? "Processing..."
                  : selectedBrand.isDeleted
                    ? "Restore"
                    : "Unlist"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminBrands;
