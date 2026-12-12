import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Truck,
  RotateCcw,
  AlertTriangle,
  Watch,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import {
  fetchCart,
  updateCartQuantity,
  removeFromCart,
} from "../redux/slices/cartSlice";
import { useAuth } from "../context/AuthContext";

const Cart = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    items,
    totalItems,
    hasOutOfStock,
    hasUnlisted,
    loading,
    actionLoading,
  } = useSelector((state) => state.cart);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [shippingConfig, setShippingConfig] = useState({
    deliveryCharge: 150,
    freeShippingThreshold: 2999,
  });

  // Auto-select all available items when cart loads
  useEffect(() => {
    const validIds = items
      .filter((i) => !i.isProductUnlisted && !i.isOutOfStock && i.product)
      .map((i) => i._id);
    setSelectedIds(validIds);
  }, [items]);

  const toggleSelectItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const selectedItems = items.filter(
    (i) =>
      selectedIds.includes(i._id) &&
      !i.isProductUnlisted &&
      !i.isOutOfStock &&
      i.product,
  );
  const selectedSubtotal = selectedItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0,
  );
  const gstAmount = Math.round(selectedSubtotal * 0.18);
  const shippingCharge =
    selectedSubtotal > shippingConfig.freeShippingThreshold ||
    selectedSubtotal === 0
      ? 0
      : shippingConfig.deliveryCharge;
  const estimatedTotal = selectedSubtotal + gstAmount + shippingCharge;
  const MAX_ORDER_AMOUNT = 500000;
  const exceedsOrderLimit = estimatedTotal > MAX_ORDER_AMOUNT;
  useEffect(() => {
    if (user) {
      dispatch(fetchCart());
    }
    api
      .get("/settings/public")
      .then((res) => {
        if (res.data?.success && res.data.settings) {
          setShippingConfig({
            deliveryCharge: res.data.settings.deliveryCharge ?? 150,
            freeShippingThreshold:
              res.data.settings.freeShippingThreshold ?? 2999,
          });
        }
      })
      .catch(() => {});
  }, [dispatch, user]);

  const handleUpdateQuantity = async (
    itemId,
    newQty,
    availableStock,
    color,
  ) => {
    if (newQty < 1) return;
    if (newQty > 5) {
      toast.error(
        "Client limit exceeded: Maximum 5 units allowed per timepiece.",
      );
      return;
    }
    const currentItem = items.find((i) => i._id === itemId);
    if (
      currentItem &&
      newQty > currentItem.quantity &&
      totalItems + (newQty - currentItem.quantity) > 10
    ) {
      toast.error("Cart limit exceeded: Maximum 10 items allowed per order.");
      return;
    }
    if (newQty > availableStock) {
      toast.error(`Only ${availableStock} units available for this edition.`);
      return;
    }

    const result = await dispatch(
      updateCartQuantity({ productId: itemId, quantity: newQty, color }),
    );
    if (updateCartQuantity.rejected.match(result)) {
      toast.error(result.payload || "Failed to update quantity");
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    const result = await dispatch(removeFromCart(itemToDelete.id));
    if (removeFromCart.fulfilled.match(result)) {
      toast.success(`Removed ${itemToDelete.name || "timepiece"} from bag`);
      setItemToDelete(null);
    } else {
      toast.error(result.payload || "Failed to remove timepiece");
    }
  };

  // If user is not logged in
  if (!user) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />
        <div className="max-w-2xl mx-auto px-4 py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1C1B1B] border border-[#4D4635] flex items-center justify-center mx-auto mb-6 text-[#FFE9B0]">
            <ShoppingBag size={28} />
          </div>
          <h2 className="text-2xl font-heading font-medium uppercase tracking-wider text-white mb-3">
            Your Bag Awaits
          </h2>
          <p className="text-xs text-[#D0C5AF]/70 max-w-md mx-auto mb-8">
            Please sign in to view your preserved horological selections and
            proceed with bespoke acquisitions.
          </p>
          <Link
            to="/login"
            className="luxury-btn-primary inline-flex !w-auto !px-8"
          >
            Sign In to View Bag
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumb Header */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-5 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-[#D0C5AF]/70 uppercase tracking-wider">
          <Link to="/" className="hover:text-[#FFE9B0] transition-colors">
            Home
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <Link to="/shop" className="hover:text-[#FFE9B0] transition-colors">
            Collections
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <span className="text-[#FFE9B0] font-medium">Bespoke Bag</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-xs text-[#D0C5AF]/70 hover:text-[#FFE9B0] uppercase tracking-wider mb-4 cursor-pointer transition-colors"
        >
          <ArrowLeft size={14} />
          <span>Back</span>
        </button>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-white tracking-wide uppercase mb-2">
              Your Horological Bag
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 tracking-wider">
              {totalItems} {totalItems === 1 ? "TIMEPIECE" : "TIMEPIECES"}{" "}
              CURATED FOR YOU
            </p>
          </div>
          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#FFE9B0]/15 hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#0B1713] border border-[#FFE9B0]/50 text-xs font-semibold uppercase tracking-wider transition-all self-start sm:self-auto"
          >
            <ArrowLeft size={14} />
            <span>Continue Shopping</span>
          </Link>
        </div>

        {/* Warning Banner: If any timepiece is out of stock or unlisted */}
        {(hasOutOfStock || hasUnlisted) && (
          <div className="mb-8 p-4 rounded-sm bg-red-950/40 border border-red-500/50 flex items-start gap-3">
            <AlertTriangle size={20} className="text-red-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-red-300">
                Action Required: Stock Alert
              </h4>
              <p className="text-xs text-red-200/80 mt-1">
                One or more timepieces in your bag are currently sold out,
                unavailable, or exceed vault stock. Please remove or adjust
                quantities before proceeding to checkout.
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="space-y-4 animate-pulse">
            {[1, 2].map((n) => (
              <div key={n} className="luxury-panel h-28" />
            ))}
          </div>
        ) : items.length === 0 ? (
          /* Empty Bag State */
          <div className="luxury-panel text-center py-20 px-6 max-w-xl mx-auto">
            <Watch size={48} className="mx-auto text-[#FFE9B0]/40 mb-4" />
            <h3 className="text-lg font-heading font-medium text-white uppercase tracking-wider mb-2">
              Your Bag is Currently Empty
            </h3>
            <p className="text-xs text-[#D0C5AF]/70 max-w-sm mx-auto mb-6">
              You have not reserved any Haute Horlogerie pieces yet. Explore our
              curated collections to begin.
            </p>
            <Link to="/shop" className="luxury-btn-gold">
              Explore Collections
            </Link>
          </div>
        ) : (
          /* Cart Content: Items + Summary */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* LEFT: Items List */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => {
                const prod = item.product;
                const isUnavailable = item.isProductUnlisted || !prod;
                const isSoldOut = item.isOutOfStock;

                return (
                  <div
                    key={item._id}
                    className={`luxury-panel !p-4 sm:!p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all ${
                      isUnavailable || isSoldOut
                        ? "border-red-500/40 bg-red-950/10"
                        : ""
                    }`}
                  >
                    {/* Checkbox + Image & Title */}
                    <div className="flex items-center gap-4 flex-1">
                      <input
                        type="checkbox"
                        disabled={isUnavailable || isSoldOut}
                        checked={
                          !isUnavailable &&
                          !isSoldOut &&
                          selectedIds.includes(item._id)
                        }
                        onChange={() => toggleSelectItem(item._id)}
                        className="w-4 h-4 accent-[#FFE9B0] cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed shrink-0"
                      />
                      <div className="w-20 h-20 bg-[#0C0C0C] border border-[#30463B]/60 rounded-sm overflow-hidden shrink-0 flex items-center justify-center">
                        {item.image ||
                        (prod?.images && prod.images.length > 0) ? (
                          <img
                            src={item.image || prod.images[0]}
                            alt={prod?.name}
                            className="w-full h-full object-cover object-center"
                          />
                        ) : (
                          <Watch size={28} className="text-gray-600" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold">
                          {prod?.brand || "HAUTE HORLOGERIE"}
                        </span>
                        <h4 className="text-sm font-medium text-[#E5E2E1] line-clamp-1">
                          {prod ? (
                            <Link
                              to={`/product/${prod._id}${item.color ? `?color=${encodeURIComponent(item.color)}` : ""}`}
                              className="hover:text-[#FFE9B0] transition-colors"
                            >
                              {prod.name}
                            </Link>
                          ) : (
                            "Unavailable Timepiece"
                          )}
                        </h4>

                        {/* Variant Color Badge */}
                        {item.color && (
                          <div className="flex items-center gap-1.5 my-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/30"
                              style={{
                                backgroundColor: item.colorCode || "#D4AF37",
                              }}
                            />
                            <span className="text-[11px] text-[#FFE9B0] uppercase tracking-wider font-mono">
                              {item.color} Edition
                            </span>
                          </div>
                        )}

                        <div className="text-xs font-semibold text-[#FFE9B0]">
                          ₹{item.price?.toLocaleString("en-IN")}
                        </div>

                        {/* Status Badges */}
                        {isUnavailable ? (
                          <span className="inline-block text-[9px] uppercase font-bold tracking-widest text-red-400 bg-red-950/60 border border-red-500/40 px-2 py-0.5 rounded-sm">
                            Unlisted / Unavailable
                          </span>
                        ) : isSoldOut ? (
                          <span className="inline-block text-[9px] uppercase font-bold tracking-widest text-red-400 bg-red-950/60 border border-red-500/40 px-2 py-0.5 rounded-sm">
                            Out of Stock
                          </span>
                        ) : item.availableStock <= 5 ? (
                          <span className="inline-block text-[9px] uppercase font-bold tracking-wider text-amber-400 bg-amber-950/60 border border-amber-500/40 px-2 py-0.5 rounded-sm">
                            Only {item.availableStock} Left In Vault
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Quantity Controls & Subtotal */}
                    <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-6 border-t sm:border-t-0 border-[#30463B]/40 pt-3 sm:pt-0">
                      {/* Quantity Selector */}
                      {!isUnavailable && !isSoldOut && (
                        <div className="flex items-center border border-[#4D4635] rounded-sm bg-[#1C1B1B]">
                          <button
                            type="button"
                            disabled={actionLoading || item.quantity <= 1}
                            onClick={() =>
                              handleUpdateQuantity(
                                item._id,
                                item.quantity - 1,
                                item.availableStock,
                                item.color,
                              )
                            }
                            className="p-1.5 hover:text-[#FFE9B0] disabled:opacity-30 cursor-pointer"
                            title="Decrease quantity"
                          >
                            <Minus size={13} />
                          </button>
                          <span className="px-3 py-1 text-xs font-bold text-[#FFE9B0] min-w-8 text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={
                              actionLoading ||
                              item.quantity >= 5 ||
                              item.quantity >= item.availableStock
                            }
                            onClick={() =>
                              handleUpdateQuantity(
                                item._id,
                                item.quantity + 1,
                                item.availableStock,
                                item.color,
                              )
                            }
                            className="p-1.5 hover:text-[#FFE9B0] disabled:opacity-30 cursor-pointer"
                            title="Increase quantity (Max 5)"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      )}

                      {/* Total for this product */}
                      <div className="text-right min-w-24">
                        <div className="text-sm font-bold text-[#FFE9B0]">
                          ₹
                          {(item.price * item.quantity).toLocaleString("en-IN")}
                        </div>
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() =>
                          setItemToDelete({
                            id: item._id,
                            name: prod?.name,
                            color: item.color,
                          })
                        }
                        className="p-2 text-gray-500 hover:text-red-400 transition-colors cursor-pointer"
                        title="Remove from bag"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="pt-4 flex justify-between items-center">
                <Link
                  to="/shop"
                  className="luxury-btn-outline !py-2 !px-4 text-xs"
                >
                  Continue Exploring Collections
                </Link>
              </div>
            </div>

            {/* RIGHT: Order Summary */}
            <div className="lg:col-span-4">
              <div className="luxury-panel space-y-6 sticky top-24">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/60">
                  Horological Summary
                </h3>

                <div className="space-y-3 text-xs text-[#D0C5AF]/80">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-semibold text-white">
                      ₹{selectedSubtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>Armored Courier Delivery</span>
                    <span
                      className={
                        shippingCharge === 0
                          ? "text-emerald-400 font-medium uppercase text-[11px] tracking-wider"
                          : "font-semibold text-emerald-400"
                      }
                    >
                      {shippingCharge === 0
                        ? "Complimentary"
                        : `+ ₹${shippingCharge}`}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>Luxury Goods Tax (GST 18%)</span>
                    <span className="font-semibold text-emerald-400">
                      + ₹{gstAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#30463B]/60 flex justify-between items-baseline">
                  <span className="text-sm font-medium uppercase tracking-wider text-white">
                    Estimated Total
                  </span>
                  <span className="text-2xl font-bold text-[#FFE9B0]">
                    ₹{estimatedTotal.toLocaleString("en-IN")}
                  </span>
                </div>

                {exceedsOrderLimit && (
                  <div className="p-3 rounded-sm bg-amber-950/50 border border-amber-500/40 text-amber-200 text-xs leading-relaxed">
                    <p className="font-semibold uppercase tracking-wider text-[11px] text-amber-300">
                      ₹5,00,000 Per Order Limit Exceeded
                    </p>
                    <p className="mt-1 text-[11px] text-amber-100/85">
                      Only ₹5,00,000 per order is allowed. Please use the
                      checkboxes to select your prioritized products within
                      ₹5,00,000 to proceed.
                    </p>
                  </div>
                )}

                {/* Requirement: Disable out of stock products and restrict checkout */}
                <button
                  type="button"
                  disabled={selectedItems.length === 0 || exceedsOrderLimit}
                  onClick={async () => {
                    if (exceedsOrderLimit) {
                      toast.error(
                        "Only ₹5,00,000 per order is allowed. Please select prioritized products within ₹5,00,000.",
                      );
                      return;
                    }
                    try {
                      const latestCart = await dispatch(fetchCart()).unwrap();
                      const chosenLatest = (latestCart.items || []).filter(
                        (i) => selectedIds.includes(i._id),
                      );
                      if (
                        chosenLatest.length === 0 ||
                        chosenLatest.some(
                          (i) => i.isOutOfStock || i.isProductUnlisted,
                        )
                      ) {
                        toast.error(
                          "One or more selected items are unavailable or out of stock.",
                        );
                        return;
                      }
                      sessionStorage.setItem(
                        "checkoutItemIds",
                        JSON.stringify(selectedIds),
                      );
                      navigate("/checkout", {
                        state: { selectedCartItemIds: selectedIds },
                      });
                    } catch {
                      toast.error("Unable to verify stock. Please try again.");
                    }
                  }}
                  className={`w-full py-4 rounded-sm text-xs font-semibold uppercase tracking-[0.15em] transition-all flex items-center justify-center gap-2 shadow-md ${
                    selectedItems.length === 0 || exceedsOrderLimit
                      ? "bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700 opacity-60"
                      : "luxury-btn-primary cursor-pointer"
                  }`}
                >
                  <span>
                    {selectedItems.length === 0
                      ? "Select Items to Checkout"
                      : exceedsOrderLimit
                        ? "Max ₹5,00,000 Per Order Allowed"
                        : `Proceed to Checkout (${selectedItems.length})`}
                  </span>
                  <ArrowRight size={14} />
                </button>

                {/* Reassurances */}
                <div className="space-y-2 pt-4 border-t border-[#30463B]/40 text-[11px] text-[#D0C5AF]/70">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={14} className="text-[#FFE9B0]" />
                    <span>Manufacturer Certified Authenticity Guarantee</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Truck size={14} className="text-[#FFE9B0]" />
                    <span>Insured & Dispatched via Armored Courier</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <RotateCcw size={14} className="text-[#FFE9B0]" />
                    <span>7-Day Complimentary Concierge Returns</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* ================= DELETE CONFIRMATION MODAL ================= */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-[#121A16] border border-[#30463B] rounded-sm max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-950/60 border border-red-500/40 text-red-400 flex items-center justify-center mx-auto">
              <AlertTriangle size={22} />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-white">
                Remove Timepiece?
              </h3>
              <p className="text-xs text-[#D0C5AF]/70 leading-relaxed">
                Are you sure you want to remove{" "}
                <span className="text-[#FFE9B0] font-medium">
                  {itemToDelete.name}
                </span>
                {itemToDelete.color && ` (${itemToDelete.color} Edition)`} from
                your bespoke bag?
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => setItemToDelete(null)}
                className="luxury-btn-outline !py-2 !px-4 text-xs cursor-pointer flex-1"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmDelete}
                className="py-2 px-4 rounded-sm bg-red-600 hover:bg-red-500 text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-md shadow-red-950/50 cursor-pointer flex-1"
              >
                {actionLoading ? "Removing..." : "Confirm Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Cart;
