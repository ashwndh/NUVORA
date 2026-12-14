import { useState, useEffect } from "react";
import {
  useParams,
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  Watch,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  ShoppingBag,
  Heart,
  ChevronRight,
  Star,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { addToCart } from "../redux/slices/cartSlice";
import { toggleWishlist } from "../redux/slices/wishlistSlice";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const ReviewsSection = ({ productId, onStatsLoaded }) => {
  const [reviews, setReviews] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedStar, setSelectedStar] = useState(null);
  const [showAll, setShowAll] = useState(false);
  const [page, setPage] = useState(1);
  const [previewImage, setPreviewImage] = useState(null);
  const PER_PAGE = 5;

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await api.get(`/reviews/${productId}`);
        if (res.data.success) {
          const fetchedReviews = res.data.reviews || [];
          const computedAvg = res.data.avgRating || 0;
          setReviews(fetchedReviews);
          setAvgRating(computedAvg);
          if (onStatsLoaded) {
            onStatsLoaded({
              avgRating: computedAvg,
              total: res.data.total ?? fetchedReviews.length,
            });
          }
        }
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    };
    if (productId) fetchReviews();
  }, [productId]);

  const renderStars = (count, size = 14) =>
    [1, 2, 3, 4, 5].map((s) => (
      <Star
        key={s}
        size={size}
        className={
          s <= count
            ? "text-[#FFE9B0] fill-[#FFE9B0]"
            : "text-[#30463B] fill-[#30463B]"
        }
      />
    ));

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => Math.round(r.rating) === star).length,
  }));

  const filteredReviews = selectedStar
    ? reviews.filter((r) => Math.round(r.rating) === selectedStar)
    : reviews;

  const totalPages = Math.ceil(filteredReviews.length / PER_PAGE);
  const paginated = showAll
    ? filteredReviews.slice((page - 1) * PER_PAGE, page * PER_PAGE)
    : filteredReviews.slice(0, 3);

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const days = Math.floor(diff / 86400000);
    if (days === 0) return "Today";
    if (days === 1) return "1 day ago";
    if (days < 7) return `${days} days ago`;
    if (days < 30)
      return `${Math.floor(days / 7)} week${Math.floor(days / 7) > 1 ? "s" : ""} ago`;
    return `${Math.floor(days / 30)} month${Math.floor(days / 30) > 1 ? "s" : ""} ago`;
  };

  if (loading) return null;

  return (
    <div className="mt-16 border-t border-[#30463B]/40 pt-12">
      {/* Heading */}
      <h2 className="text-center text-lg font-heading font-semibold uppercase tracking-[0.25em] text-white mb-10">
        Customer Reviews
      </h2>

      {reviews.length === 0 ? (
        <p className="text-center text-xs text-[#D0C5AF]/50 italic">
          No reviews yet. Be the first to review this product.
        </p>
      ) : (
        <div className="flex flex-col lg:flex-row gap-10">
          {/* LEFT — Rating Summary */}
          <div className="lg:w-64 shrink-0 space-y-5">
            <div className="text-center">
              <div className="text-5xl font-bold text-[#FFE9B0] font-mono">
                {avgRating}
              </div>
              <div className="flex justify-center mt-2">
                {renderStars(Math.round(avgRating), 16)}
              </div>
              <p className="text-[11px] text-[#D0C5AF]/50 mt-2 uppercase tracking-wider">
                Based on {reviews.length} review
                {reviews.length !== 1 ? "s" : ""}
              </p>
            </div>
            {/* Star bars (clickable filter) */}
            <div className="space-y-2">
              {ratingCounts.map(({ star, count }) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    setSelectedStar((prev) => (prev === star ? null : star));
                    setPage(1);
                  }}
                  className={`w-full flex items-center gap-2 px-2 py-1 rounded-sm transition-colors cursor-pointer ${
                    selectedStar === star
                      ? "bg-[#1E2E28] border border-[#FFE9B0]/40"
                      : "hover:bg-[#1E2E28]/50"
                  }`}
                >
                  <span className="text-[11px] text-[#D0C5AF]/60 w-6 text-right shrink-0">
                    {star}
                  </span>
                  <Star
                    size={10}
                    className="text-[#FFE9B0] fill-[#FFE9B0] shrink-0"
                  />
                  <div className="flex-1 h-1.5 bg-[#1E2E28] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FFE9B0] rounded-full transition-all"
                      style={{
                        width:
                          reviews.length > 0
                            ? `${(count / reviews.length) * 100}%`
                            : "0%",
                      }}
                    />
                  </div>
                  <span className="text-[11px] text-[#D0C5AF]/40 w-5 shrink-0">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT — Review List */}
          <div className="flex-1 space-y-5">
            {/* Star Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pb-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedStar(null);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-sm text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                  selectedStar === null
                    ? "bg-[#FFE9B0] text-[#0B1713]"
                    : "bg-[#121C18] text-[#D0C5AF]/70 border border-[#30463B]/50 hover:border-[#FFE9B0]/40"
                }`}
              >
                All ({reviews.length})
              </button>
              {[5, 4, 3, 2, 1].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    setSelectedStar((prev) => (prev === star ? null : star));
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-sm text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                    selectedStar === star
                      ? "bg-[#FFE9B0] text-[#0B1713]"
                      : "bg-[#121C18] text-[#D0C5AF]/70 border border-[#30463B]/50 hover:border-[#FFE9B0]/40"
                  }`}
                >
                  <span>{star}</span>
                  <Star
                    size={11}
                    className={
                      selectedStar === star
                        ? "fill-[#0B1713] text-[#0B1713]"
                        : "fill-[#FFE9B0] text-[#FFE9B0]"
                    }
                  />
                </button>
              ))}
            </div>

            {paginated.length === 0 ? (
              <div className="p-6 rounded-sm bg-[#121C18] border border-[#30463B]/40 text-center space-y-2">
                <p className="text-xs text-[#D0C5AF]/60">
                  No {selectedStar}-star reviews yet.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStar(null);
                    setPage(1);
                  }}
                  className="text-[11px] uppercase tracking-wider text-[#FFE9B0] underline cursor-pointer"
                >
                  Show All Reviews
                </button>
              </div>
            ) : (
              paginated.map((r) => (
                <div
                  key={r._id}
                  className="p-5 rounded-sm bg-[#121C18] border border-[#30463B]/40 space-y-3"
                >
                  {/* Top row: stars + date */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex">{renderStars(r.rating, 13)}</div>
                    <span className="text-[10px] text-[#D0C5AF]/40 shrink-0">
                      {timeAgo(r.createdAt)}
                    </span>
                  </div>
                  {/* Title */}
                  {r.title && (
                    <p className="text-sm font-semibold text-white">
                      {r.title}
                    </p>
                  )}
                  {/* Comment */}
                  {r.comment && (
                    <p className="text-xs text-[#D0C5AF]/75 leading-relaxed">
                      {r.comment}
                    </p>
                  )}
                  {/* Images */}
                  {r.images?.length > 0 && (
                    <div className="flex gap-2 flex-wrap">
                      {r.images.map((img, i) => (
                        <img
                          key={i}
                          src={img}
                          alt="review"
                          onClick={() => setPreviewImage(img)}
                          className="w-16 h-16 rounded-sm object-cover border border-[#30463B]/40 cursor-zoom-in hover:border-[#FFE9B0]/70 transition-colors"
                        />
                      ))}
                    </div>
                  )}
                  {/* User row */}
                  <div className="flex items-center gap-2 pt-1 border-t border-[#30463B]/30">
                    <div className="w-6 h-6 rounded-full bg-[#30463B] flex items-center justify-center text-[10px] text-[#FFE9B0] font-bold uppercase shrink-0">
                      {r.user?.name?.[0] || "U"}
                    </div>
                    <span className="text-[11px] text-[#D0C5AF]/60 font-medium">
                      {r.user?.name || "Customer"}
                    </span>
                    {r.variantColor && (
                      <span className="text-[10px] text-[#D0C5AF]/40">
                        · {r.variantColor}
                      </span>
                    )}
                    <span className="ml-auto text-[9px] uppercase tracking-widest text-[#D4AF37] font-semibold border border-[#D4AF37]/30 px-2 py-0.5 rounded-sm">
                      Verified Purchase
                    </span>
                  </div>
                </div>
              ))
            )}

            {/* View All Reviews / Show Less Toggle */}
            {filteredReviews.length > 3 && (
              <div className="flex items-center justify-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAll((prev) => !prev);
                    setPage(1);
                  }}
                  className="px-5 py-2 rounded-sm border border-[#FFE9B0]/40 text-[#FFE9B0] hover:bg-[#FFE9B0] hover:text-[#0B1713] text-xs font-semibold uppercase tracking-widest transition-all cursor-pointer"
                >
                  {showAll
                    ? "Show Less"
                    : `View All Reviews (${filteredReviews.length})`}
                </button>
              </div>
            )}

            {/* Pagination (Only when View All is expanded) */}
            {showAll && totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-7 h-7 rounded-sm text-xs font-semibold cursor-pointer transition-all ${
                        p === page
                          ? "bg-[#FFE9B0] text-[#0B1713]"
                          : "bg-[#1E2E28] text-[#D0C5AF]/60 hover:bg-[#30463B]"
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {previewImage && (
        <div
          className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4 sm:p-8 backdrop-blur-md cursor-zoom-out"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute top-6 right-6 text-gray-400 hover:text-[#FFE9B0] p-2 bg-[#161616] border border-[#30463B] rounded-full transition-colors z-50 text-sm font-bold w-9 h-9 flex items-center justify-center"
            title="Close Preview"
          >
            ✕
          </button>
          <img
            src={previewImage}
            alt="Review preview"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl cursor-default"
          />
        </div>
      )}
    </div>
  );
};

const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const colorParam = searchParams.get("color");
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { actionLoading } = useSelector((state) => state.cart);
  const { items: wishlistItems } = useSelector((state) => state.wishlist);

  const [product, setProduct] = useState(null);
  const [brandInfo, setBrandInfo] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [reviewStats, setReviewStats] = useState({ avgRating: 0, total: 0 });
  const [isUnavailable, setIsUnavailable] = useState(false);
    const [quantity, setQuantity] = useState(1);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [togglingWishlist, setTogglingWishlist] = useState(false);
  const currentWishlistKey = selectedVariant
    ? `${product?._id}-${selectedVariant.color}`
    : `${product?._id}-default`;
  const isInWishlist = wishlistItems.some(
    (item) => (item.wishlistKey || item._id) === currentWishlistKey,
  );

  // Interactive Zoom / Lightbox State
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  // Amazon-Style Dynamic Hover Zoom States
  const [zoomPos, setZoomPos] = useState({ x: 50, y: 50 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e) => {
    const { left, top, width, height } =
      e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - left) / width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - top) / height) * 100));
    setZoomPos({ x, y });
  };
  useEffect(() => {
    const fetchProductDetails = async () => {
      setLoading(true);
      try {
        const response = await api.get(`/products/${id}`);
        if (response.data.success) {
          setProduct(response.data.product);
          setBrandInfo(response.data.brandInfo || null);
          setRelatedProducts(response.data.relatedProducts || []);
          setSelectedImage(0);
          setQuantity(1);
        }
      } catch (error) {
        // If product is unlisted or soft-deleted, set unavailable state
        setIsUnavailable(true);
      } finally {
        setLoading(false);
      }
    };

    fetchProductDetails();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id, navigate]);
  // Automatically select variant from URL if specified, otherwise default to first in-stock
  useEffect(() => {
    if (product?.variants && product.variants.length > 0) {
      const matchedByUrl = colorParam
        ? product.variants.find(
            (v) => v.color.toLowerCase() === colorParam.toLowerCase(),
          )
        : null;

      const firstAvailable =
        product.variants.find((v) => v.stock > 0) || product.variants[0];
      setSelectedVariant(matchedByUrl || firstAvailable);
    } else {
      setSelectedVariant(null);
    }
  }, [product, colorParam]);

  const handleAddToBag = async () => {
    if (!user) {
      toast.error("Please sign in to add timepieces to your bag.");
      navigate("/login", { state: { from: `/product/${id}` } });
      return;
    }

    try {
      const variantPhoto =
        (selectedVariant?.images && selectedVariant.images[0]) ||
        displayImages[0] ||
        product.images?.[0];

      const resultAction = await dispatch(
        addToCart({
          productId: product._id,
          quantity,
          color: selectedVariant ? selectedVariant.color : null,
          colorCode: selectedVariant ? selectedVariant.colorCode : null,
          image: variantPhoto,
        }),
      );

      if (addToCart.fulfilled.match(resultAction)) {
        toast.success(
          `Added ${quantity} timepiece(s) (${selectedVariant?.color || "Edition"}) to your bag!`,
        );
      } else {
        toast.error(resultAction.payload || "Failed to add to bag");
      }
    } catch {
      toast.error("Something went wrong. Please try again.");
    }
  };

  const handleToggleWishlist = async () => {
    if (!user) {
      toast.error("Please sign in to save timepieces to your wishlist.");
      navigate("/login", { state: { from: `/product/${id}` } });
      return;
    }

    if (togglingWishlist) return;
    setTogglingWishlist(true);

    try {
      const variantPhoto = displayImages[0] || product.images?.[0];
      const resultAction = await dispatch(
        toggleWishlist({
          ...product,
          selectedVariant,
          displayImage: variantPhoto,
        }),
      );

      if (toggleWishlist.fulfilled.match(resultAction)) {
        if (isInWishlist) {
          toast.success(
            `Removed ${selectedVariant ? selectedVariant.color : ""} edition from wishlist`,
            { id: "wishlist-toast" },
          );
        } else {
          toast.success(
            `Saved ${selectedVariant ? selectedVariant.color : ""} edition to your wishlist`,
            { id: "wishlist-toast" },
          );
        }
      } else {
        toast.error(resultAction.payload || "Failed to update wishlist", {
          id: "wishlist-toast",
        });
      }
    } finally {
      setTogglingWishlist(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 flex-1 w-full animate-pulse">
          <div className="h-4 bg-[#1C1B1B] w-48 rounded mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            <div className="aspect-square bg-[#141414] rounded-sm" />
            <div className="space-y-6">
              <div className="h-4 bg-[#1C1B1B] w-24 rounded" />
              <div className="h-8 bg-[#1C1B1B] w-3/4 rounded" />
              <div className="h-6 bg-[#1C1B1B] w-1/3 rounded" />
              <div className="h-24 bg-[#1C1B1B] rounded" />
              <div className="h-12 bg-[#1C1B1B] w-full rounded" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Elegant Screen if product was Soft Deleted / Unlisted
  if (isUnavailable) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />
        <div className="max-w-xl mx-auto px-6 py-28 text-center my-auto flex-1 flex flex-col justify-center items-center">
          <div className="w-16 h-16 rounded-full bg-red-950/40 border border-red-500/40 flex items-center justify-center mb-6">
            <Watch size={30} className="text-red-400" />
          </div>
          <span className="text-[10px] uppercase tracking-[0.25em] text-red-400 font-semibold block mb-2">
            Archived Edition
          </span>
          <h2 className="text-2xl font-heading font-medium text-white mb-3">
            Timepiece Currently Unavailable
          </h2>
          <p className="text-xs text-[#D0C5AF]/70 leading-relaxed mb-8 max-w-md">
            This bespoke timepiece has been unlisted from the NUVORA catalog or
            is no longer available in our active collection.
          </p>
          <Link
            to="/shop"
            className="luxury-btn-gold inline-flex items-center gap-2"
          >
            Explore Active Collections
          </Link>
        </div>
      </div>
    );
  }

  if (!product) return null;

  const activeRegularPrice =
    selectedVariant?.regularPrice > 0
      ? selectedVariant.regularPrice
      : product.regularPrice;
  const activeSalePrice =
    selectedVariant?.regularPrice > 0
      ? selectedVariant.salePrice
      : product.salePrice;

  const hasDiscount = activeSalePrice && activeSalePrice < activeRegularPrice;
  const discountPercent = hasDiscount
    ? Math.round(
        ((activeRegularPrice - activeSalePrice) / activeRegularPrice) * 100,
      )
    : 0;

  const validVariantImages = (selectedVariant?.images || []).filter((img) =>
    product?.images?.includes(img),
  );
  const displayImages =
    validVariantImages.length > 0 ? validVariantImages : product?.images || [];
  // Effective stock: uses selected variant stock if variants exist, otherwise general stock
  const effectiveStock = selectedVariant
    ? selectedVariant.stock
    : product.stock || 0;
  const isOutOfStock = effectiveStock === 0;
  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* ================= 1. BREADCRUMBS ================= */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-4 px-4 sm:px-8 text-xs text-[#D0C5AF]/70 uppercase tracking-wider">
        <div className="max-w-7xl mx-auto flex items-center gap-2 overflow-x-auto">
          <Link to="/" className="hover:text-[#FFE9B0] transition-colors">
            Home
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <Link to="/shop" className="hover:text-[#FFE9B0] transition-colors">
            Shop
          </Link>
          {product.category?.name && (
            <>
              <ChevronRight size={12} className="text-gray-500" />
              <Link
                to={`/shop?category=${product.category?._id || product.category}`}
                className="hover:text-[#FFE9B0] transition-colors"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <ChevronRight size={12} className="text-gray-500" />
          <span className="text-[#FFE9B0] font-medium truncate max-w-xs">
            {product.name}
          </span>
        </div>
      </div>

      {/* ================= 2. MAIN PRODUCT VIEW ================= */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* LEFT: Zoomable Main Image + Thumbnails */}
          <div className="lg:col-span-6 space-y-4">
            {/* Main Product Image */}
            <div
              onClick={() => setIsLightboxOpen(true)}
              onMouseEnter={() => setIsHovered(true)}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setIsHovered(false)}
              className="w-full aspect-square bg-[#121212] border border-[#30463B]/60 rounded-sm overflow-hidden relative cursor-crosshair flex items-center justify-center group"
            >
              {/* Badges */}
              <div className="absolute top-4 left-4 z-20 flex flex-col gap-2 pointer-events-none">
                {isOutOfStock ? (
                  <span className="bg-red-950/90 text-red-300 border border-red-500/50 text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-sm shadow-md">
                    Out of Stock
                  </span>
                ) : effectiveStock <= 5 ? (
                  <span className="bg-amber-950/90 text-amber-300 border border-amber-500/50 text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-sm shadow-md">
                    Only {effectiveStock} Left In Stock
                  </span>
                ) : (
                  <span className="bg-[#121E19]/90 text-[#FFE9B0] border border-[#FFE9B0]/40 text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-sm">
                    In Stock
                  </span>
                )}

                {hasDiscount && (
                  <span className="bg-[#FFE9B0] text-[#131313] text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 rounded-sm shadow-md">
                    {discountPercent}% OFF
                  </span>
                )}
              </div>

              {/* Main Image */}
              {product.images && product.images.length > 0 ? (
                <img
                  src={displayImages[selectedImage] || displayImages[0]}
                  alt={product.name}
                  style={{
                    transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    transform: isHovered ? "scale(2.5)" : "scale(1)",
                  }}
                  className="w-full h-full object-contain object-center transition-transform duration-100 ease-out pointer-events-none will-change-transform"
                />
              ) : (
                <Watch size={64} className="text-gray-600" />
              )}

              {/* Status Hint Badge */}
              <div className="absolute bottom-3 right-3 bg-black/75 backdrop-blur-sm border border-gray-700/50 px-3 py-1 rounded text-[10px] uppercase tracking-wider text-[#FFE9B0] opacity-80 group-hover:opacity-100 transition-opacity pointer-events-none">
                {isHovered
                  ? "Inspecting Timepiece"
                  : "Hover to Zoom • Click to Expand"}
              </div>
            </div>

            {/* Thumbnail Gallery (Filtered by Selected Color) */}
            {displayImages && displayImages.length > 1 && (
              <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
                {displayImages.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`aspect-square bg-[#121212] border rounded-sm overflow-hidden transition-all ${
                      selectedImage === idx
                        ? "border-[#FFE9B0] ring-1 ring-[#FFE9B0]/60"
                        : "border-[#30463B]/50 hover:border-gray-500 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Product Details & Purchase Actions */}
          <div className="lg:col-span-6 flex flex-col justify-start">
            {/* Brand Link & Dynamic Variant SKU */}
            <div className="flex items-center justify-between mb-2">
              <Link
                to={`/shop?brand=${encodeURIComponent(product.brand)}`}
                className="text-xs uppercase tracking-[0.25em] text-[#D4AF37] font-semibold hover:underline inline-block"
                title={`Explore all ${product.brand} timepieces`}
              >
                {product.brand}
              </Link>

              {(selectedVariant?.sku || product.sku) && (
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-widest bg-[#161616] px-2.5 py-0.5 border border-[#30463B]/60 rounded-sm">
                  SKU:{" "}
                  <span className="text-[#FFE9B0] font-bold">
                    {selectedVariant?.sku || product.sku}
                  </span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide mb-4">
              {product.name}
            </h1>

            {/* Dynamic Product Rating & Reviews */}
            <div className="flex items-center gap-3 mb-6 pb-6 border-b border-[#30463B]/40">
              <div className="flex items-center text-[#FFE9B0]">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={14}
                    className={
                      star <= Math.round(reviewStats.avgRating)
                        ? "fill-[#FFE9B0] text-[#FFE9B0]"
                        : "fill-[#30463B] text-[#30463B]"
                    }
                  />
                ))}
              </div>
              <span className="text-xs text-[#D0C5AF]/70 font-medium tracking-wider">
                {reviewStats.total > 0
                  ? `${Number(reviewStats.avgRating).toFixed(1)} / 5.0 (${reviewStats.total} Client Review${reviewStats.total !== 1 ? "s" : ""})`
                  : "No reviews yet"}
              </span>
            </div>

            {/* Pricing Section */}
            <div className="mb-6">
              <div className="flex items-baseline gap-3">
                {hasDiscount ? (
                  <>
                    <span className="text-3xl font-bold text-[#FFE9B0]">
                      ₹{activeSalePrice.toLocaleString("en-IN")}
                    </span>
                    <span className="text-base text-gray-500 line-through">
                      ₹{activeRegularPrice.toLocaleString("en-IN")}
                    </span>
                    <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded">
                      Save ₹
                      {(activeRegularPrice - activeSalePrice).toLocaleString(
                        "en-IN",
                      )}
                    </span>
                  </>
                ) : (
                  <span className="text-3xl font-bold text-[#FFE9B0]">
                    ₹{activeRegularPrice.toLocaleString("en-IN")}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#D0C5AF]/60 tracking-wider mt-1">
                Inclusive of all applicable luxury taxes & insured delivery.
              </p>
            </div>

            {/* Description */}
            <div className="luxury-panel !p-4 mb-6">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D0C5AF] mb-2">
                Horological Overview
              </h3>
              <p className="text-xs sm:text-sm text-[#D0C5AF]/80 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>

            {/* Color / Edition Swatches */}
            {product.variants && product.variants.length > 0 && (
              <div className="mb-6 pb-6 border-b border-[#30463B]/40">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs uppercase tracking-wider text-[#D0C5AF] font-medium flex items-center gap-2">
                    <span>Color Edition:</span>
                    <span className="text-white font-semibold">
                      {selectedVariant?.color || "Select Color"}
                    </span>
                  </span>

                  {/* Per-variant live stock indicator */}
                  {selectedVariant && (
                    <span
                      className={`text-[10px] font-semibold tracking-wider uppercase px-2.5 py-0.5 rounded-full border ${
                        selectedVariant.stock === 0
                          ? "bg-red-950/80 text-red-300 border-red-500/40"
                          : selectedVariant.stock <= 5
                            ? "bg-amber-950/80 text-amber-300 border-amber-500/40"
                            : "bg-emerald-950/80 text-emerald-300 border-emerald-500/40"
                      }`}
                    >
                      {selectedVariant.stock === 0
                        ? "Out of Stock"
                        : selectedVariant.stock <= 5
                          ? `Only ${selectedVariant.stock} Left`
                          : "In Stock"}
                    </span>
                  )}
                </div>

                {/* Color Swatch Buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {product.variants.map((v) => {
                    const isSelected = selectedVariant?.color === v.color;
                    const isVariantOut = v.stock === 0;

                    return (
                      <button
                        key={v.color}
                        type="button"
                        onClick={() => {
                          setSelectedVariant(v);
                          setSelectedImage(0);
                          setQuantity(1);
                          setSearchParams(
                            { color: v.color },
                            { replace: true },
                          );
                        }}

                        className={`flex items-center gap-2 px-3 py-2 rounded-sm border text-xs transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#FFE9B0] bg-[#FFE9B0]/15 text-[#FFE9B0] shadow-sm"
                            : "border-[#30463B]/70 bg-[#161616] text-[#D0C5AF] hover:border-gray-500 hover:text-white"
                        } ${isVariantOut ? "opacity-50" : ""}`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: v.colorCode || "#D4AF37" }}
                        />
                        <span className="font-medium">{v.color}</span>
                        {isVariantOut && (
                          <span className="text-[9px] uppercase text-red-400 font-bold ml-1">
                            (Out of Stock)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Purchase Action: Quantity & Add to Cart */}
            <div className="space-y-4 mb-8">
              {!isOutOfStock && (
                <div className="flex items-center gap-4">
                  <label className="text-xs uppercase tracking-wider text-[#D0C5AF] font-medium">
                    Quantity:
                  </label>
                  <div className="flex items-center border border-[#4D4635] rounded-sm bg-[#1C1B1B]">
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((prev) => Math.max(1, prev - 1))
                      }
                      disabled={quantity <= 1}
                      className="px-3 py-1.5 text-sm hover:text-[#FFE9B0] disabled:opacity-30"
                    >
                      -
                    </button>
                    <span className="px-4 py-1.5 text-xs font-bold text-[#FFE9B0] min-w-10 text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((prev) =>
                          Math.min(effectiveStock, prev + 1),
                        )
                      }
                      disabled={quantity >= effectiveStock || quantity >= 5}
                      className="px-3 py-1.5 text-sm hover:text-[#FFE9B0] disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                  <span className="text-[11px] text-gray-500">
                    (Max 5 units per client)
                  </span>
                </div>
              )}

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  disabled={isOutOfStock || actionLoading}
                  onClick={handleAddToBag}
                  className={`flex-1 py-3.5 px-6 rounded-sm text-xs font-semibold uppercase tracking-[0.15em] transition-all flex items-center justify-center gap-2 ${
                    isOutOfStock
                      ? "bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700"
                      : "luxury-btn-primary !w-auto cursor-pointer"
                  }`}
                >
                  <ShoppingBag size={16} />
                  <span>
                    {actionLoading
                      ? "Securing..."
                      : isOutOfStock
                        ? "Out of Stock"
                        : "Add To Bag"}
                  </span>
                </button>

                <button
                  type="button"
                  title="Save to Wishlist"
                  onClick={handleToggleWishlist}
                  className={`luxury-btn-outline !py-3 !px-4 transition-colors cursor-pointer ${
                    isInWishlist
                      ? "border-[#FFE9B0] text-[#FFE9B0] bg-[#FFE9B0]/10"
                      : ""
                  }`}
                >
                  <Heart
                    size={18}
                    className={isInWishlist ? "fill-[#FFE9B0]" : ""}
                  />
                </button>
              </div>
            </div>

            {/* Luxury Assurances */}
            <div className="grid grid-cols-2 gap-4 pt-6 border-t border-[#30463B]/40 text-xs text-[#D0C5AF]/80">
              <div className="flex items-start gap-2.5">
                <ShieldCheck size={18} className="text-[#FFE9B0] shrink-0" />
                <div>
                  <h4 className="font-semibold text-white uppercase text-[11px] tracking-wider">
                    5-Year Warranty
                  </h4>
                  <p className="text-[10px] text-gray-400">
                    Official manufacturer warranty included
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Truck size={18} className="text-[#FFE9B0] shrink-0" />
                <div>
                  <h4 className="font-semibold text-white uppercase text-[11px] tracking-wider">
                    Insured Transit
                  </h4>
                  <p className="text-[10px] text-gray-400">
                    Complimentary armored courier delivery
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Sparkles size={18} className="text-[#FFE9B0] shrink-0" />
                <div>
                  <h4 className="font-semibold text-white uppercase text-[11px] tracking-wider">
                    Certified Authentic
                  </h4>
                  <p className="text-[10px] text-gray-400">
                    Serial number recorded & verified
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <RotateCcw size={18} className="text-[#FFE9B0] shrink-0" />
                <div>
                  <h4 className="font-semibold text-white uppercase text-[11px] tracking-wider">
                    Concierge Returns
                  </h4>
                  <p className="text-[10px] text-gray-400">
                    7-day doorstep complimentary returns
                  </p>
                </div>
              </div>
            </div>

            {/* Brand Story / Description Block */}
            {brandInfo?.description && (
              <div className="mt-6 p-4 rounded-sm bg-[#161616] border border-[#30463B]/50">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] uppercase tracking-[0.2em] text-[#FFE9B0] font-semibold">
                    The Maison — {product.brand}
                  </span>
                  <Link
                    to={`/shop?brand=${encodeURIComponent(product.brand)}`}
                    className="text-[10px] text-[#FFE9B0]/70 hover:text-[#FFE9B0] transition-colors"
                  >
                    View All {product.brand} &rarr;
                  </Link>
                </div>
                <p className="text-xs text-[#D0C5AF]/80 leading-relaxed font-light">
                  {brandInfo.description}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* ================= 3. RELATED RECOMMENDATIONS ================= */}
        {relatedProducts.length > 0 && (
          <div className="mt-20 pt-12 border-t border-[#30463B]/50">
            <div className="text-center mb-10">
              <span className="text-xs uppercase tracking-[0.25em] text-[#D4AF37] font-semibold">
                CURATED RECOMMENDATIONS
              </span>
              <h2 className="text-2xl font-heading font-medium text-white tracking-wide mt-1">
                You May Also Admire
              </h2>
              <div className="w-10 h-0.5 bg-[#D4AF37] mx-auto mt-2" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((rel) => {
                const relDiscount =
                  rel.salePrice && rel.salePrice < rel.regularPrice;
                return (
                  <Link
                    key={rel._id}
                    to={`/product/${rel._id}`}
                    className="home-watch-card group p-4 bg-[#141414] border border-[#30463B]/40 hover:border-[#FFE9B0]/60 transition-all"
                  >
                    <div className="w-full aspect-square bg-[#0C0C0C] rounded-sm overflow-hidden mb-3 flex items-center justify-center">
                      {rel.images && rel.images.length > 0 ? (
                        <img
                          src={rel.images[0]}
                          alt={rel.name}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <Watch size={32} className="text-gray-600" />
                      )}
                    </div>
                    <span className="text-[9px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">
                      {rel.brand}
                    </span>
                    <h4 className="text-xs font-medium text-[#E5E2E1] group-hover:text-[#FFE9B0] transition-colors line-clamp-1 mb-1">
                      {rel.name}
                    </h4>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-bold text-[#FFE9B0]">
                        ₹
                        {(relDiscount
                          ? rel.salePrice
                          : rel.regularPrice
                        ).toLocaleString("en-IN")}
                      </span>
                      {relDiscount && (
                        <span className="text-[10px] text-gray-500 line-through">
                          ₹{rel.regularPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>
      {/* ================= LIGHTBOX / FULLSCREEN ZOOM MODAL ================= */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 bg-black/95 z-50 flex items-center justify-center p-4 sm:p-8 backdrop-blur-md cursor-zoom-out"
          onClick={() => setIsLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setIsLightboxOpen(false)}
            className="absolute top-6 right-6 text-gray-400 hover:text-[#FFE9B0] p-2 bg-[#161616] border border-[#30463B] rounded-full transition-colors z-50 text-sm font-bold w-9 h-9 flex items-center justify-center"
            title="Close Preview"
          >
            ✕
          </button>
          <div className="relative max-w-4xl max-h-[85vh] flex items-center justify-center">
            <img
              src={displayImages[selectedImage] || displayImages[0]}
              alt={product.name}
              className="max-w-full max-h-[85vh] object-contain rounded shadow-2xl"
            />
          </div>
        </div>
      )}
      {/* Reviews Section */}
      <ReviewsSection productId={id} onStatsLoaded={setReviewStats} />
    </div>
  );
};

export default ProductDetails;
