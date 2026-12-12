import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Watch,
  Search,
  X,
  Plus,
  Edit2,
  Trash2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Boxes,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import AdminLayout from "./AdminLayout";

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalProducts: 0,
    limit: 8,
  });

  // Soft Delete / Toggle Status Modal States
  const [targetProduct, setTargetProduct] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Quick Inventory Stock Modal
  const [stockProduct, setStockProduct] = useState(null);
  const [stockForm, setStockForm] = useState({ stock: 0, variants: [] });
  const [savingStock, setSavingStock] = useState(false);

  const openStockModal = (prod) => {
    setStockProduct(prod);
    setStockForm({
      stock: prod.stock || 0,
      variants: (prod.variants || []).map((v) => ({ ...v })),
    });
  };

  const handleSaveStock = async (e) => {
    e.preventDefault();
    setSavingStock(true);
    try {
      const res = await api.patch(
        `/admin/products/${stockProduct._id}/stock`,
        stockForm,
      );
      if (res.data.success) {
        toast.success("Inventory stock updated!");
        setStockProduct(null);
        fetchProducts(page, search, selectedCategory);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update stock");
    } finally {
      setSavingStock(false);
    }
  };

  const navigate = useNavigate();

  // 1. Fetch Categories for Dropdown Filter
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get("/admin/categories?limit=100");
        if (response.data.success) {
          setCategories(response.data.categories);
        }
      } catch (err) {
        // ignore
      }
    };
    fetchCategories();
  }, []);

  // 2. Fetch Products with Search, Category Filter, Pagination & Descending Sort
  const fetchProducts = async (
    targetPage = page,
    searchQuery = search,
    catFilter = selectedCategory,
  ) => {
    setLoading(true);
    try {
      const response = await api.get(
        `/admin/products?page=${targetPage}&limit=8&search=${encodeURIComponent(
          searchQuery,
        )}&category=${catFilter === "all" ? "" : catFilter}`,
      );
      if (response.data.success) {
        setProducts(response.data.products);
        setPagination({
          totalPages: response.data.totalPages,
          totalProducts: response.data.totalProducts,
          limit: response.data.limit,
          currentPage: response.data.currentPage,
        });
      }
    } catch (error) {
      if (error.response?.status === 403 || error.response?.status === 401) {
        toast.error("You are not authorized to access this page");
        navigate("/login");
      } else {
        toast.error(error.response?.data?.message || "Failed to load products");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts(page, search, selectedCategory);
  }, [page, selectedCategory]);

  // 3. Search Submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProducts(1, search, selectedCategory);
  };

  // 4. Clear Search Button
  const handleClearSearch = () => {
    setSearch("");
    setPage(1);
    fetchProducts(1, "", selectedCategory);
  };

  // 5. Open Soft Delete / Unlist Modal
  const openConfirmModal = (prod) => {
    setTargetProduct(prod);
    setShowConfirmModal(true);
  };

  // 6. Execute Soft Delete / Unlist / Restore
  const handleToggleStatus = async () => {
    if (!targetProduct) return;
    setActionLoading(true);

    try {
      const response = await api.patch(
        `/admin/products/${targetProduct._id}/toggle-status`,
      );
      if (response.data.success) {
        toast.success(response.data.message);
        setShowConfirmModal(false);
        setTargetProduct(null);
        fetchProducts(page, search, selectedCategory);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update product status",
      );
    } finally {
      setActionLoading(false);
    }
  };

  // Format currency helper
  const formatPrice = (val) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(val);

  return (
    <AdminLayout>
      <div className="p-6 lg:p-10 max-w-7xl mx-auto space-y-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#30463B]/60 pb-6">
          <div>
            <div className="flex items-center gap-3">
              <Watch className="text-[#FFE9B0]" size={26} />
              <h1 className="text-2xl lg:text-3xl font-heading font-medium tracking-wide text-[#E5E2E1]">
                Product Management
              </h1>
            </div>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Add, edit, manage inventory, and list luxury watches in the NUVORA
              catalog.
            </p>
          </div>

          <Link to="/admin/products/add" className="luxury-btn-gold">
            <Plus size={16} /> ADD PRODUCT
          </Link>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#141C18] border border-[#30463B]/60 p-4 rounded-sm">
          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            {/* Search Input with Clear Button */}
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2 w-full sm:w-auto"
            >
              <div className="relative w-full sm:w-72">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search watch name, brand..."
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
                className="bg-[#FFE9B0] hover:bg-[#ebd59f] text-[#131313] px-3.5 py-2.5 rounded-sm text-xs font-semibold uppercase tracking-wider shrink-0 transition-all shadow-sm"
              >
                Search
              </button>
            </form>

            {/* Category Dropdown Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="luxury-input-sm !w-auto bg-[#1C1B1B] text-xs cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-[#D0C5AF]/60">
            Total Products:{" "}
            <span className="text-[#FFE9B0] font-medium">
              {pagination.totalProducts}
            </span>
          </div>
        </div>

        {/* Products Table (Admin Table Layout) */}
        <div className="admin-table-container">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="admin-table-head">
                <tr>
                  <th className="py-3.5 px-6">Product</th>
                  <th className="py-3.5 px-6">Category</th>
                  <th className="py-3.5 px-6">Regular Price</th>
                  <th className="py-3.5 px-6">Sale Price</th>
                  <th className="py-3.5 px-6">Stock</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#30463B]/40">
                {loading ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="py-12 text-center text-[#D0C5AF]/50"
                    >
                      Loading products...
                    </td>
                  </tr>
                ) : products.length === 0 ? (
                  <tr>
                    <td
                      colSpan="7"
                      className="py-12 text-center text-[#D0C5AF]/50"
                    >
                      No products found.
                    </td>
                  </tr>
                ) : (
                  products.map((prod) => (
                    <tr
                      key={prod._id}
                      className="hover:bg-[#1C2822]/40 transition-colors"
                    >
                      {/* Product Thumbnail & Details */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3.5">
                          <div className="w-12 h-12 rounded-sm bg-[#1C1B1B] border border-[#30463B]/80 overflow-hidden shrink-0">
                            {prod.images && prod.images[0] ? (
                              <img
                                src={prod.images[0]}
                                alt={prod.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#D0C5AF]/40">
                                <Watch size={20} />
                              </div>
                            )}
                          </div>
                          <div>
                            <div className="font-medium text-[#F5F0E8]">
                              {prod.name}
                            </div>
                            <div className="text-[11px] text-[#FFE9B0]/80 uppercase tracking-wider mt-0.5">
                              {prod.brand}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-6 text-[#D0C5AF]/80">
                        {prod.category?.name || (
                          <span className="italic text-[#D0C5AF]/40">
                            Uncategorized
                          </span>
                        )}
                      </td>

                      {/* Regular Price */}
                      <td className="py-4 px-6 font-mono text-[#F5F0E8]">
                        {formatPrice(prod.regularPrice)}
                      </td>
                      {/* Sale Price / Effective Offer Price */}
                      <td className="py-4 px-6 font-mono">
                        {(() => {
                          const prodPct = prod.offerPercentage || 0;
                          const catPct = prod.category?.offerPercentage || 0;
                          const bestPct = Math.max(prodPct, catPct);
                          const offerPrice =
                            bestPct > 0 && prod.regularPrice > 0
                              ? Math.round(
                                  prod.regularPrice * (1 - bestPct / 100),
                                )
                              : null;
                          const effectiveSale =
                            prod.salePrice && offerPrice
                              ? Math.min(prod.salePrice, offerPrice)
                              : prod.salePrice || offerPrice;

                          if (!effectiveSale) {
                            return <span className="text-[#D0C5AF]/40">—</span>;
                          }
                          return (
                            <div className="flex flex-col gap-0.5">
                              <span className="text-emerald-400 font-medium">
                                {formatPrice(effectiveSale)}
                              </span>
                              {bestPct > 0 && (
                                <span className="text-[10px] text-[#FFE9B0]">
                                  {bestPct}% OFF (
                                  {prodPct >= catPct ? "Prod" : "Cat"})
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Stock Quantity & Badge */}
                      <td className="py-4 px-6 font-mono">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider ${
                            prod.stock === 0
                              ? "bg-red-500/15 text-red-400 border border-red-500/30"
                              : prod.stock <= 5
                                ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                                : "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          }`}
                        >
                          {prod.stock === 0
                            ? "Out of Stock"
                            : `${prod.stock} Units`}
                        </span>
                      </td>

                      {/* Status Badge */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                            !prod.isDeleted
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                              : "bg-red-500/10 text-red-400 border-red-500/30"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              !prod.isDeleted ? "bg-emerald-400" : "bg-red-400"
                            }`}
                          />
                          {!prod.isDeleted ? "Listed" : "Unlisted"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openStockModal(prod)}
                            className="p-1.5 rounded bg-[#1C1B1B] hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#131313] border border-[#30463B]/80 transition-all cursor-pointer"
                            title="Manage Inventory / Stock"
                          >
                            <Boxes size={13} />
                          </button>

                          <Link
                            to={`/admin/products/edit/${prod._id}`}
                            className="p-1.5 rounded bg-[#1C1B1B] hover:bg-[#FFE9B0] text-[#D0C5AF] hover:text-[#131313] border border-[#30463B]/80 transition-all"
                            title="Edit Product"
                          >
                            <Edit2 size={13} />
                          </Link>

                          <button
                            onClick={() => openConfirmModal(prod)}
                            className={`p-1.5 rounded border transition-all ${
                              !prod.isDeleted
                                ? "bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border-red-500/30"
                                : "bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border-emerald-500/30"
                            }`}
                            title={
                              !prod.isDeleted
                                ? "Unlist / Soft Delete"
                                : "Restore / List"
                            }
                          >
                            {!prod.isDeleted ? (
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
          {pagination.totalProducts > 0 && (
            <div className="flex items-center justify-between px-6 py-4 border-t border-[#30463B]/50 bg-[#161616]">
              <span className="text-xs text-[#D0C5AF]/60">
                Page{" "}
                <span className="text-[#FFE9B0] font-semibold">{page}</span> of{" "}
                <span className="text-[#FFE9B0] font-semibold">
                  {pagination.totalPages}
                </span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  className="p-1.5 rounded border border-[#30463B] text-[#D0C5AF] hover:text-[#FFE9B0] hover:border-[#FFE9B0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages || loading}
                  onClick={() => setPage((p) => p + 1)}
                  className="p-1.5 rounded border border-[#30463B] text-[#D0C5AF] hover:text-[#FFE9B0] hover:border-[#FFE9B0] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* --- SOFT DELETE / TOGGLE STATUS CONFIRMATION MODAL --- */}
      {showConfirmModal && targetProduct && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center">
            <div
              className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 border ${
                !targetProduct.isDeleted
                  ? "bg-red-500/10 text-red-400 border-red-500/20"
                  : "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              }`}
            >
              <AlertTriangle size={24} />
            </div>

            <h3 className="luxury-modal-title">
              {!targetProduct.isDeleted
                ? "Unlist Product?"
                : "Restore Product?"}
            </h3>

            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              {!targetProduct.isDeleted ? (
                <>
                  Are you sure you want to unlist{" "}
                  <strong className="text-[#FFE9B0]">
                    "{targetProduct.name}"
                  </strong>
                  ? It will immediately be hidden from customer product listings
                  and search.
                </>
              ) : (
                <>
                  Restore{" "}
                  <strong className="text-[#FFE9B0]">
                    "{targetProduct.name}"
                  </strong>{" "}
                  to make it visible and available for purchase again?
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
                  !targetProduct.isDeleted
                    ? "bg-red-500/20 hover:bg-red-500/30 text-red-300 border-red-500/40"
                    : "bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40"
                }`}
              >
                {actionLoading
                  ? "Processing..."
                  : !targetProduct.isDeleted
                    ? "Confirm Unlist"
                    : "Confirm Restore"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Quick Inventory / Stock Modal */}
      {stockProduct && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <h3 className="luxury-modal-title">
              Inventory — {stockProduct.name}
            </h3>
            <form onSubmit={handleSaveStock} className="space-y-4">
              {stockForm.variants.length > 0 ? (
                <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                  {stockForm.variants.map((v, idx) => (
                    <div
                      key={v._id || idx}
                      className="flex items-center justify-between p-3 rounded bg-[#121212] border border-[#30463B]/50"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full border border-white/30"
                          style={{ backgroundColor: v.colorCode || "#D4AF37" }}
                        />
                        <span className="text-xs font-medium text-white">
                          {v.color}
                        </span>
                      </div>
                      <input
                        type="number"
                        min="0"
                        value={v.stock}
                        onChange={(e) => {
                          const val = Math.max(
                            0,
                            parseInt(e.target.value, 10) || 0,
                          );
                          const updated = stockForm.variants.map((item, i) =>
                            i === idx ? { ...item, stock: val } : item,
                          );
                          const total = updated.reduce(
                            (s, item) => s + (item.stock || 0),
                            0,
                          );
                          setStockForm({ stock: total, variants: updated });
                        }}
                        className="luxury-input-sm !py-1 w-24 text-center font-mono text-xs"
                      />
                    </div>
                  ))}
                  <p className="text-xs text-[#FFE9B0] text-right font-semibold">
                    Total Stock: {stockForm.stock} Units
                  </p>
                </div>
              ) : (
                <div>
                  <label className="luxury-label-sm">Stock Units</label>
                  <input
                    type="number"
                    min="0"
                    value={stockForm.stock}
                    onChange={(e) =>
                      setStockForm({
                        ...stockForm,
                        stock: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="luxury-input-sm w-full font-mono"
                  />
                </div>
              )}

              <div className="flex justify-end gap-3 pt-3 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => setStockProduct(null)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStock}
                  className="luxury-btn-gold cursor-pointer"
                >
                  {savingStock ? "Saving..." : "Save Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminProducts;
