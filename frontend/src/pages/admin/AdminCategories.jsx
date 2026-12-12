import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FolderTree,
  Search,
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

const AdminCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalCategories: 0,
    limit: 8,
  });

  //add/edit modal status
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    offerPercentage: "",
  });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  //soft delete
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const navigate = useNavigate();

  //1.fetch categories from backend
  const fetchCategories = async (targetPage = page, searchQuery = search) => {
    setLoading(true);
    try {
      const response = await api.get(
        `/admin/categories?page=${targetPage}&limit=8&search=${encodeURIComponent(searchQuery)}`,
      );
      if (response.data.success) {
        setCategories(response.data.categories);
        setPagination({
          totalPages: response.data.totalPages,
          totalCategories: response.data.totalCategories,
          limit: response.data.limit,
        });
      }
    } catch (error) {
      if (error.response?.status === 403 || error.response?.status === 401) {
        toast.error("You are not authorized to access this page");
        navigate("/login");
      } else {
        toast.error(
          error.response?.data?.message || "failed to load categories",
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories(page, search);
  }, [page]);

  //2.search submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchCategories(1, search);
  };

  //3.clear search button
  const handleClearSearch = () => {
    setSearch("");
    setPage(1);
    fetchCategories(1, "");
  };

  //form validation
  const validateForm = () => {
    const errors = {};
    const cleanName = formData.name ? formData.name.trim() : "";

    if (!cleanName) {
      errors.name = "Category name is required";
    } else if (cleanName.length < 3) {
      errors.name = "Category name must be at least 3 characters long";
    } else if (cleanName.length > 50) {
      errors.name = "Category name cannot exceed 50 characters";
    } else if (!/[a-zA-Z]/.test(cleanName)) {
      errors.name =
        "Category name must contain letters (cannot be only numbers or symbols)";
    }

    if (formData.description && formData.description.length > 300) {
      errors.description = "Description cannot exceed 300 characters";
    }

    if (
      formData.offerPercentage !== "" &&
      formData.offerPercentage !== null &&
      formData.offerPercentage !== undefined
    ) {
      const pct = Number(formData.offerPercentage);
      if (isNaN(pct) || pct < 0 || pct > 90) {
        errors.offerPercentage = "Offer percentage must be between 0% and 90%";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  //4.open add modal
  const openAddModal = () => {
    setFormData({ name: "", description: "", offerPercentage: "" });
    setFormErrors({});
    setShowAddModal(true);
  };

  //5.handle add category
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        offerPercentage:
          formData.offerPercentage === ""
            ? 0
            : Number(formData.offerPercentage),
      };
      const response = await api.post("/admin/categories", payload);
      if (response.data.success) {
        toast.success(response.data.message || "category created successfully");
        setShowAddModal(false);
        setFormData({ name: "", description: "", offerPercentage: "" });

        setPage(1);
        fetchCategories(1, search);
      }
    } catch (error) {
      const errorMsg =
        error.response?.data?.message || "Failed to create category";
      toast.error(errorMsg);
      setFormErrors({ name: errorMsg });
    } finally {
      setSubmitting(false);
    }
  };

  // 6. Open Edit Modal
  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setFormData({
      name: cat.name,
      description: cat.description || "",
      offerPercentage:
        cat.offerPercentage > 0 ? String(cat.offerPercentage) : "",
    });
    setFormErrors({});
    setShowEditModal(true);
  };

  // 7. Handle Edit Category
  const handleEditCategory = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      const payload = {
        ...formData,
        offerPercentage:
          formData.offerPercentage === ""
            ? 0
            : Number(formData.offerPercentage),
      };
      const response = await api.put(
        `/admin/categories/${editingCategory._id}`,
        payload,
      );
      if (response.data.success) {
        toast.success(response.data.message || "Category updated successfully");
        setShowEditModal(false);
        setEditingCategory(null);
        fetchCategories(page, search);
      }
    } catch (error) {
      const errorMsg =
        error.response?.data?.message || "Failed to update category";
      toast.error(errorMsg);
      setFormErrors({ name: errorMsg });
    } finally {
      setSubmitting(false);
    }
  };

  //8.open soft delete/unlist confirm modal
  const openConfirmModal = (cat) => {
    setSelectedCategory(cat);
    setShowConfirmModal(true);
  };

  //9.execute soft delete/unlist/restore
  const handleToggleStatus = async () => {
    if (!selectedCategory) return;
    setActionLoading(true);
    try {
      const response = await api.patch(
        `/admin/categories/${selectedCategory._id}/toggle-status`,
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setShowConfirmModal(false);
        setSelectedCategory(null);
        fetchCategories(page, search);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update category status",
      );
    } finally {
      setActionLoading(false);
    }
  };
  return (
    <AdminLayout>
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#30463B]/60 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <FolderTree className="text-[#FFE9B0]" size={26} />
              <h1 className="text-2xl lg:text-3xl font-heading font-medium tracking-wide text-[#E5E2E1]">
                Category Management
              </h1>
            </div>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Organize, add, edit, and manage luxury watch categories in the
              NUVORA catalog.
            </p>
          </div>
          <button onClick={openAddModal} className="luxury-btn-gold">
            <Plus size={16} /> ADD CATEGORY
          </button>
        </div>
        {/* Search Bar with Clear Button */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#141C18] border border-[#30463B]/60 p-4 rounded-sm">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center w-full sm:w-auto gap-2"
          >
            <div className="relative w-full sm:w-80">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search categories..."
                className="luxury-input-sm !pl-10 !pr-10"
              />
              {search && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0] transition-colors p-0.5"
                  title="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="bg-[#FFE9B0] hover:bg-[#ebd59f] text-[#131313] px-4 py-2.5 rounded-sm text-xs font-semibold uppercase tracking-wider shrink-0 transition-all shadow-sm"
            >
              Search
            </button>
          </form>
          <div className="text-xs text-[#D0C5AF]/60">
            Total Categories:{" "}
            <span className="text-[#FFE9B0] font-medium">
              {pagination.totalCategories}
            </span>
          </div>
        </div>
        {/* Categories Table */}
        <div className="admin-table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="admin-table-head">
                {" "}
                <tr className="border-b border-[#30463B]/80 bg-[#101713] text-[#D0C5AF]/70 uppercase tracking-wider text-[11px]">
                  <th className="py-3.5 px-4 font-medium">Category Name</th>
                  <th className="py-3.5 px-4 font-medium text-center">
                    Products
                  </th>
                  <th className="py-3.5 px-4 font-medium text-center">Offer</th>
                  <th className="py-3.5 px-4 font-medium">Created Date</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30463B]/40">
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="py-12 text-center text-[#D0C5AF]/50"
                    >
                      Loading categories...
                    </td>
                  </tr>
                ) : categories.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="py-12 text-center text-[#D0C5AF]/50"
                    >
                      No categories found.
                    </td>
                  </tr>
                ) : (
                  categories.map((cat) => (
                    <tr
                      key={cat._id}
                      className="hover:bg-[#1C2822]/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-medium text-[#F5F0E8]">
                        {cat.name}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FFE9B0]/10 text-[#FFE9B0] border border-[#FFE9B0]/30">
                          {cat.productCount || 0}{" "}
                          {cat.productCount === 1 ? "Product" : "Products"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {cat.offerPercentage > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-[#D4AF37]/15 text-[#FFE9B0] border border-[#D4AF37]/40">
                            {cat.offerPercentage}% OFF
                          </span>
                        ) : (
                          <span className="text-[#D0C5AF]/40">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-[#D0C5AF]/70 font-mono text-[11px]">
                        {new Date(cat.createdAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase ${
                            !cat.isDeleted
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : "bg-red-500/15 text-red-400 border border-red-500/30"
                          }`}
                        >
                          {!cat.isDeleted ? "Listed" : "Unlisted"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          {/* Edit Button */}
                          <button
                            onClick={() => openEditModal(cat)}
                            className="p-1.5 rounded bg-[#1C2822] hover:bg-[#FFE9B0] text-[#D0C5AF] hover:text-[#131313] border border-[#30463B]/80 transition-all"
                            title="Edit Category"
                          >
                            <Edit2 size={13} />
                          </button>
                          {/* Soft Delete / Restore Button */}
                          <button
                            onClick={() => openConfirmModal(cat)}
                            className={`p-1.5 rounded border transition-all ${
                              !cat.isDeleted
                                ? "bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border-red-500/30"
                                : "bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border-emerald-500/30"
                            }`}
                            title={
                              !cat.isDeleted
                                ? "Unlist / Soft Delete"
                                : "Restore / List"
                            }
                          >
                            {!cat.isDeleted ? (
                              <Trash2 size={13} />
                            ) : (
                              <RotateCcw size={13} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {/* Pagination Controls */}
          <div className="p-4 border-t border-[#30463B]/60 bg-[#101713] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-[#D0C5AF]/60">
              Page{" "}
              <span className="text-[#FFE9B0]">
                {pagination.totalPages === 0 ? 0 : page}
              </span>{" "}
              of <span className="text-[#FFE9B0]">{pagination.totalPages}</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                disabled={page <= 1 || loading}
                className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#1C2822] border border-[#30463B]/80 text-[#D0C5AF] hover:text-[#FFE9B0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={14} /> Previous
              </button>
              <button
                onClick={() =>
                  setPage((prev) => Math.min(prev + 1, pagination.totalPages))
                }
                disabled={page >= pagination.totalPages || loading}
                className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#1C2822] border border-[#30463B]/80 text-[#D0C5AF] hover:text-[#FFE9B0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Next <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
      {/* --- ADD CATEGORY MODAL --- */}
      {showAddModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <div className="flex items-center justify-between border-b border-[#30463B]/60 pb-3">
              <h3 className="luxury-modal-title !mb-0 text-base">
                Add New Category
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-[#D0C5AF]/60 hover:text-[#FFE9B0]"
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={handleAddCategory}
              className="space-y-4 mt-4 text-xs"
            >
              <div>
                <label className="luxury-label-sm">Category Name *</label>

                <input
                  type="text"
                  value={formData.name}
                  maxLength={30}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (formErrors.name)
                      setFormErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  placeholder="e.g. Chronographs"

                  className={`luxury-input-sm ${formErrors.name ? "border-red-500 focus:border-red-500" : ""}`}
                />
                <span>{formData.name.length}/30</span>
                {formErrors.name && (
                  <p className="text-red-400 text-[11px] mt-1 flex items-center gap-1 font-medium">
                    {formErrors.name}
                  </p>
                )}
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-[#D0C5AF]/80 mb-1">
                  Description
                </label>
                <textarea
                  rows="3"
                  value={formData.description}
                  maxLength={200}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Short description of this luxury category..."
                  className="luxury-input-sm"
                />
                <span>{formData.description.length}/200</span>
                {formErrors.description && (
                  <p className="text-red-400 text-[10px] mt-1">
                    {formErrors.description}
                  </p>
                )}
              </div>
              <div>
                <label className="luxury-label-sm">Category Offer (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={formData.offerPercentage}
                  onChange={(e) => {
                    setFormData({
                      ...formData,
                      offerPercentage: e.target.value,
                    });
                    if (formErrors.offerPercentage)
                      setFormErrors((prev) => ({
                        ...prev,
                        offerPercentage: "",
                      }));
                  }}
                  placeholder="0 (No category offer)"
                  className={`luxury-input-sm font-mono ${formErrors.offerPercentage ? "border-red-500 focus:border-red-500" : ""}`}
                />
                <p className="text-[10px] text-[#D0C5AF]/60 mt-1">
                  Applies to all watches in this category when higher than the
                  product offer (0–90%).
                </p>
                {formErrors.offerPercentage && (
                  <p className="text-red-400 text-[11px] mt-1 font-medium">
                    {formErrors.offerPercentage}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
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
                  {submitting ? "Creating..." : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* --- EDIT CATEGORY MODAL --- */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-[#141C18] border border-[#30463B] rounded-sm p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#30463B]/60 pb-3">
              <h3 className="text-base font-heading font-medium tracking-wide text-[#E5E2E1]">
                Edit Category
              </h3>
              <button
                onClick={() => setShowEditModal(false)}
                className="text-[#D0C5AF]/60 hover:text-[#FFE9B0]"
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={handleEditCategory}
              className="space-y-4 mt-4 text-xs"
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="luxury-label-sm !mb-0">
                    Category Name *
                  </label>
                  <span className="text-[10px] font-mono text-[#D0C5AF]/50">
                    {formData.name?.length || 0}/50
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={50}
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (formErrors.name)
                      setFormErrors((prev) => ({ ...prev, name: "" }));
                  }}
                  className={`luxury-input-sm ${formErrors.name ? "border-red-500 focus:border-red-500" : ""}`}
                />
                {formErrors.name && (
                  <p className="text-red-400 text-[11px] mt-1 font-medium">
                    {formErrors.name}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="luxury-label-sm !mb-0">Description</label>
                  <span className="text-[10px] font-mono text-[#D0C5AF]/50">
                    {formData.description?.length || 0}/300
                  </span>
                </div>
                <textarea
                  rows="3"
                  maxLength={300}
                  value={formData.description}
                  onChange={(e) => {
                    setFormData({ ...formData, description: e.target.value });
                    if (formErrors.description)
                      setFormErrors((prev) => ({ ...prev, description: "" }));
                  }}
                  className="luxury-input-sm resize-none"
                />
                {formErrors.description && (
                  <p className="text-red-400 text-[11px] mt-1 font-medium">
                    {formErrors.description}
                  </p>
                )}
              </div>
              <div>
                <label className="luxury-label-sm">Category Offer (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={formData.offerPercentage}
                  onChange={(e) => {
                    setFormData({
                      ...formData,
                      offerPercentage: e.target.value,
                    });
                    if (formErrors.offerPercentage)
                      setFormErrors((prev) => ({
                        ...prev,
                        offerPercentage: "",
                      }));
                  }}
                  placeholder="0 (No category offer)"
                  className={`luxury-input-sm font-mono ${formErrors.offerPercentage ? "border-red-500 focus:border-red-500" : ""}`}
                />
                <p className="text-[10px] text-[#D0C5AF]/60 mt-1">
                  Applies to all watches in this category when higher than the
                  product offer (0–90%).
                </p>
                {formErrors.offerPercentage && (
                  <p className="text-red-400 text-[11px] mt-1 font-medium">
                    {formErrors.offerPercentage}
                  </p>
                )}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 border border-[#30463B]/80 text-[#D0C5AF] hover:text-[#FFE9B0] rounded-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-[#FFE9B0] hover:bg-[#FFE9B0]/90 text-[#131313] font-semibold uppercase tracking-wider rounded-sm disabled:opacity-50 transition-colors"
                >
                  {submitting ? "Updating..." : "Update Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- SOFT DELETE / TOGGLE STATUS CONFIRMATION MODAL --- */}
      {showConfirmModal && selectedCategory && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 border ${
                !selectedCategory.isDeleted
                  ? "bg-red-500/10 text-red-400 border-red-500/20"
                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              }`}
            >
              <AlertTriangle size={24} />
            </div>

            <h3 className="luxury-modal-title">
              {!selectedCategory.isDeleted
                ? "Unlist Category?"
                : "Restore Category?"}
            </h3>

            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              {!selectedCategory.isDeleted ? (
                <>
                  Are you sure you want to unlist{" "}
                  <strong className="text-[#FFE9B0]">
                    "{selectedCategory.name}"
                  </strong>
                  ? Products belonging to this category will be hidden from
                  customer store listings.
                </>
              ) : (
                <>
                  Restore{" "}
                  <strong className="text-[#FFE9B0]">
                    "{selectedCategory.name}"
                  </strong>{" "}
                  to make this category active and visible across the store
                  again?
                </>
              )}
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
                onClick={handleToggleStatus}
                className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm border ${
                  !selectedCategory.isDeleted
                    ? "bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/40"
                    : "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40"
                }`}
              >
                {actionLoading
                  ? "Processing..."
                  : !selectedCategory.isDeleted
                    ? "Confirm Unlist"
                    : "Confirm Restore"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
export default AdminCategories;
