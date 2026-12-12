import { Link, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { Heart, Trash2, ShoppingBag, Watch, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import { removeFromWishlist } from "../redux/slices/wishlistSlice";
import { addToCart } from "../redux/slices/cartSlice";
import { useAuth } from "../context/AuthContext";

const Wishlist = () => {
  const { items } = useSelector((state) => state.wishlist);
  const { actionLoading } = useSelector((state) => state.cart);
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleRemove = (productId, productName) => {
    dispatch(removeFromWishlist(productId));
    toast.success(`Removed "${productName}" from your wishlist.`);
  };

  const handleMoveToBag = async (product) => {
    if (!user) {
      toast.error("Please sign in to add timepieces to your bag.");
      navigate("/login", { state: { from: "/wishlist" } });
      return;
    }

    if (product.isUnlisted) {
      toast.error("This timepiece is currently unavailable.");
      return;
    }

    if (product.stock === 0) {
      toast.error("This timepiece is currently sold out.");
      return;
    }

    try {
      const resultAction = await dispatch(
        addToCart({
          productId: product._id,
          quantity: 1,
          color: product.selectedVariant?.color || null,
          colorCode: product.selectedVariant?.colorCode || null,
          image: product.displayImage || null,
        }),
      );
      if (addToCart.fulfilled.match(resultAction)) {
        toast.success(`Moved "${product.name}" to your bag!`);
      } else {
        toast.error(resultAction.payload || "Failed to add to bag");
      }
    } catch {
      toast.error("Failed to move timepiece to bag.");
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-12 flex-1 w-full">
        {/* Breadcrumbs & Header */}
        <div className="mb-8 border-b border-[#30463B]/50 pb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs text-[#D0C5AF]/70 hover:text-[#FFE9B0] uppercase tracking-wider mb-4 cursor-pointer transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back</span>
          </button>
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
            <Link to="/" className="hover:text-[#FFE9B0] transition-colors">
              Home
            </Link>
            <span>/</span>
            <span className="text-[#FFE9B0]">Wishlist</span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <div>
              <span className="text-xs uppercase tracking-[0.25em] text-[#D4AF37] font-semibold block mb-1">
                PRIVATE RESERVES
              </span>
              <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
                Curated Wishlist
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <p className="text-xs text-[#D0C5AF]/70">
                {items.length} {items.length === 1 ? "timepiece" : "timepieces"}{" "}
                saved in your private vault
              </p>
              <Link
                to="/shop"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#FFE9B0]/15 hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#0B1713] border border-[#FFE9B0]/50 text-xs font-semibold uppercase tracking-wider transition-all"
              >
                <ArrowLeft size={14} />
                <span>Continue Shopping</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {items.length === 0 ? (
          <div className="luxury-panel p-12 sm:p-20 text-center max-w-xl mx-auto my-8">
            <div className="w-16 h-16 rounded-full bg-[#1C1B1B] border border-[#30463B]/60 flex items-center justify-center text-[#D0C5AF]/50 mx-auto mb-4">
              <Heart size={28} />
            </div>
            <h3 className="text-lg font-heading font-medium text-white mb-2">
              Your Wishlist Is Empty
            </h3>
            <p className="text-xs text-gray-400 mb-8 max-w-sm mx-auto leading-relaxed">
              Explore our certified vault of Haute Horlogerie timepieces and
              reserve your desires.
            </p>
            <Link
              to="/shop"
              className="luxury-btn-gold inline-flex items-center gap-2"
            >
              <Watch size={16} />
              <span>Explore Vault</span>
            </Link>
          </div>
        ) : (
          /* Wishlist Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {items.map((product) => {
              const isUnlisted = Boolean(product.isUnlisted);
              const isOutOfStock = product.stock === 0;
              const isUnavailable = isUnlisted || isOutOfStock;
              const hasDiscount =
                product.salePrice && product.salePrice < product.regularPrice;
              return (
                <div
                  key={product.wishlistKey || product._id}
                  className="home-watch-card group flex flex-col justify-between p-4 bg-[#141414] border border-[#30463B]/40 hover:border-[#FFE9B0]/60 transition-all rounded-sm relative"
                >
                  {/* Remove Button */}
                  {/* Remove Button */}
                  {/* Remove Button */}
                  <button
                    type="button"
                    onClick={() =>
                      handleRemove(
                        product.wishlistItemId || product._id,
                        product.name,
                      )
                    }
                    className="absolute top-3 right-3 z-10 p-2 bg-transparent backdrop-blur-sm border border-white/15 text-red-500 hover:bg-red-600/25 hover:border-red-500/60 hover:text-red-400 rounded-full transition-all cursor-pointer"
                    title="Remove from wishlist"
                  >
                    <Trash2 size={18} />
                  </button>

                  {/* Product Image & Link */}
                  <Link
                    to={`/product/${product._id}${product.selectedVariant?.color ? `?color=${encodeURIComponent(product.selectedVariant.color)}` : ""}`}
                    className="block"
                  >
                    <div className="w-full aspect-square bg-[#0C0C0C] rounded-sm overflow-hidden mb-3 flex items-center justify-center relative">
                      {product.displayImage ||
                      (product.images && product.images.length > 0) ? (
                        <img
                          src={product.displayImage || product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <Watch size={36} className="text-gray-600" />
                      )}

                      {isUnavailable && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex items-center justify-center">
                          <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 bg-red-950/80 text-red-300 border border-red-500/40 rounded-full">
                            {isUnlisted ? "Unavailable" : "Out of Stock"}
                          </span>
                        </div>
                      )}
                    </div>

                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold block mb-1">
                      {product.brand}
                    </span>
                    <h3 className="text-sm font-medium text-[#E5E2E1] group-hover:text-[#FFE9B0] transition-colors line-clamp-1 mb-1">
                      {product.name}
                    </h3>

                    {/* Selected Variant Color Badge */}
                    {product.selectedVariant && (
                      <div className="flex items-center gap-1.5 mb-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/30"
                          style={{
                            backgroundColor:
                              product.selectedVariant.colorCode || "#D4AF37",
                          }}
                        />
                        <span className="text-[11px] text-[#FFE9B0] uppercase tracking-wider font-mono">
                          {product.selectedVariant.color} Edition
                        </span>
                      </div>
                    )}
                  </Link>

                  {/* Price & Move To Bag Button */}
                  <div className="mt-auto pt-3 border-t border-[#30463B]/40">
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-sm font-bold text-[#FFE9B0]">
                        ₹
                        {(hasDiscount
                          ? product.salePrice
                          : product.regularPrice
                        ).toLocaleString("en-IN")}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs text-gray-500 line-through">
                          ₹{product.regularPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isUnavailable || actionLoading}
                      onClick={() => handleMoveToBag(product)}
                      className={`w-full py-2.5 px-4 rounded-sm text-xs font-semibold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                        isUnavailable
                          ? "bg-[#1C1B1B] text-gray-500 border border-gray-800 cursor-not-allowed"
                          : "luxury-btn-primary cursor-pointer"
                      }`}
                    >
                      <ShoppingBag size={14} />
                      <span>
                        {isUnlisted
                          ? "Unavailable"
                          : isOutOfStock
                            ? "Out of Stock"
                            : "Move To Bag"}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default Wishlist;
