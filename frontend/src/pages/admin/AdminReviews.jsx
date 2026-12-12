import { useState, useEffect } from "react";
import { Star, Search, X, Watch } from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [previewImg, setPreviewImg] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== searchQuery) {
        setSearchQuery(searchInput.trim());
        setPage(1);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const fetchReviews = async () => {
      setLoading(true);
      try {
        const res = await api.get("/admin/reviews", {
          params: {
            search: searchQuery,
            rating: ratingFilter,
            page,
            limit: 10,
          },
        });
        if (res.data.success) {
          setReviews(res.data.reviews || []);
          setTotalPages(res.data.totalPages || 1);
          setTotal(res.data.total || 0);
        }
      } catch {
        toast.error("Failed to load reviews");
      } finally {
        setLoading(false);
      }
    };
    fetchReviews();
  }, [searchQuery, ratingFilter, page]);

  const renderStars = (count) =>
    [1, 2, 3, 4, 5].map((s) => (
      <Star
        key={s}
        size={12}
        className={
          s <= count ? "text-[#FFE9B0] fill-[#FFE9B0]" : "text-[#30463B]"
        }
      />
    ));

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 mb-1">
              Catalog &amp; Feedback
            </p>
            <h1 className="text-2xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
              Review Management
            </h1>
          </div>
          <span className="text-xs font-mono text-[#FFE9B0] bg-[#141414] border border-[#30463B]/60 px-3.5 py-1.5 rounded-sm self-start sm:self-auto">
            {total} Total Review{total !== 1 ? "s" : ""}
          </span>
        </div>

        {/* Compact Search (Left) + Rating Filter (Right) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search reviews..."
              className="luxury-input-sm w-full !pl-9 !pr-8 text-xs"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setSearchQuery("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50 hover:text-white cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={ratingFilter}
            onChange={(e) => {
              setRatingFilter(e.target.value);
              setPage(1);
            }}
            className="luxury-input-sm w-full sm:w-44 text-xs"
          >
            <option value="all" className="bg-[#0B1713]">
              All Ratings
            </option>
            <option value="5" className="bg-[#0B1713]">
              5 Stars
            </option>
            <option value="4" className="bg-[#0B1713]">
              4 Stars
            </option>
            <option value="3" className="bg-[#0B1713]">
              3 Stars
            </option>
            <option value="2" className="bg-[#0B1713]">
              2 Stars
            </option>
            <option value="1" className="bg-[#0B1713]">
              1 Star
            </option>
          </select>
        </div>

        {/* Table Container */}
        <div className="luxury-panel !p-0 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/70">
              Loading customer reviews...
            </div>
          ) : reviews.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/60">
              No reviews found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#121C18] border-b border-[#30463B]/60 text-[10px] uppercase tracking-widest text-[#D0C5AF]/70">
                    <th className="py-3.5 px-4 font-semibold">Product</th>
                    <th className="py-3.5 px-4 font-semibold">Customer</th>
                    <th className="py-3.5 px-4 font-semibold">Order</th>
                    <th className="py-3.5 px-4 font-semibold">Rating</th>
                    <th className="py-3.5 px-4 font-semibold">Review</th>
                    <th className="py-3.5 px-4 font-semibold text-right">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30463B]/40 text-xs">
                  {reviews.map((r) => {
                    const matchedVariant = r.product?.variants?.find(
                      (v) => v.color === r.variantColor,
                    );
                    const thumb =
                      matchedVariant?.images?.[0] || r.product?.images?.[0];

                    return (
                      <tr
                        key={r._id}
                        className="hover:bg-[#172620]/40 transition-colors align-top"
                      >
                        {/* Product */}
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3 min-w-[180px]">
                            <div className="w-10 h-10 rounded-sm bg-black border border-[#30463B]/50 overflow-hidden shrink-0">
                              {thumb ? (
                                <img
                                  src={thumb}
                                  alt={r.product?.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Watch
                                  size={16}
                                  className="m-auto mt-2.5 text-gray-600"
                                />
                              )}
                            </div>
                            <div>
                              <p className="font-medium text-white line-clamp-1">
                                {r.product?.name || "Product"}
                              </p>
                              {r.variantColor && (
                                <p className="text-[10px] text-[#D4AF37] uppercase tracking-wider">
                                  {r.variantColor}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Customer */}
                        <td className="py-4 px-4 min-w-[150px]">
                          <p className="text-white font-medium">
                            {r.user?.name || "Customer"}
                          </p>
                          <p className="text-[10px] text-[#D0C5AF]/60">
                            {r.user?.email || ""}
                          </p>
                        </td>

                        {/* Order ID */}
                        <td className="py-4 px-4 font-mono text-[11px] text-[#FFE9B0] whitespace-nowrap">
                          {r.order?.orderId || "N/A"}
                        </td>

                        {/* Rating */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-0.5">
                            {renderStars(r.rating)}
                          </div>
                          <span className="text-[10px] text-[#D0C5AF]/60 mt-1 block">
                            {r.rating} / 5
                          </span>
                        </td>

                        {/* Review Title, Comment & Photos */}
                        <td className="py-4 px-4 max-w-xs">
                          {r.title && (
                            <p className="font-semibold text-[#FFE9B0] mb-0.5">
                              {r.title}
                            </p>
                          )}
                          {r.comment ? (
                            <p className="text-[#D0C5AF]/80 leading-relaxed line-clamp-3">
                              {r.comment}
                            </p>
                          ) : (
                            <span className="text-[#D0C5AF]/40 italic text-[11px]">
                              No comment
                            </span>
                          )}
                          {r.images?.length > 0 && (
                            <div className="flex gap-1.5 mt-2 flex-wrap">
                              {r.images.map((img, i) => (
                                <img
                                  key={i}
                                  src={img}
                                  alt="review"
                                  onClick={() => setPreviewImg(img)}
                                  className="w-10 h-10 rounded-sm object-cover border border-[#30463B]/60 cursor-pointer hover:border-[#FFE9B0] transition-colors"
                                />
                              ))}
                            </div>
                          )}
                        </td>

                        {/* Date */}
                        <td className="py-4 px-4 text-right text-[11px] text-[#D0C5AF]/60 whitespace-nowrap">
                          {new Date(r.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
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

      {/* Image Preview Modal */}
      {previewImg && (
        <div
          className="luxury-modal-backdrop cursor-pointer"
          onClick={() => setPreviewImg(null)}
        >
          <div
            className="relative max-w-lg w-full p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewImg(null)}
              className="absolute -top-2 -right-2 bg-[#0B1713] border border-[#FFE9B0]/50 text-[#FFE9B0] rounded-full p-1.5 cursor-pointer"
            >
              <X size={14} />
            </button>
            <img
              src={previewImg}
              alt="Review preview"
              className="w-full max-h-[80vh] object-contain rounded-sm border border-[#30463B]"
            />
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminReviews;
