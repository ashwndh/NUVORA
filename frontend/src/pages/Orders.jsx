import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
  User,
  Package,
  MapPin,
  LogOut,
  Search,
  X,
  ChevronRight,
  Watch,
  ArrowLeft,
  Wallet,
  Gift,
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { addToCart } from "../redux/slices/cartSlice";
import RetryPaymentModal, { openRazorpayForRetry } from "./RetryPaymentModal";
import { generateInvoicePDF } from "../utils/invoiceGenerator";

const FILTER_TABS = [
  { label: "ALL ORDERS", value: "all" },
  { label: "PROCESSING", value: "Pending" },
  { label: "SHIPPED", value: "Shipped" },
  { label: "DELIVERED", value: "Delivered" },
  { label: "CANCELLED", value: "Cancelled" },
];

const getStatusBadgeClass = (status) => {
  switch (status) {
    case "Pending":
      return "bg-amber-950/60 text-amber-300 border-amber-500/40";
    case "Shipped":
    case "Out for Delivery":
      return "bg-sky-950/60 text-sky-300 border-sky-500/40";
    case "Delivered":
    case "Refunded":
      return "bg-emerald-950/60 text-emerald-300 border-emerald-500/40";
    case "Cancelled":
    case "Return Rejected":
      return "bg-red-950/60 text-red-300 border-red-500/40";
    default:
      return "bg-[#FFE9B0]/15 text-[#FFE9B0] border-[#FFE9B0]/40";
  }
};

const Orders = () => {
  const { user, logout, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [activeSearch, setActiveSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate("/login", { state: { from: "/orders" } });
      return;
    }

    const fetchOrders = async () => {
      setLoading(true);
      try {
        const res = await api.get("/orders/my-orders", {
          params: activeSearch ? { search: activeSearch } : {},
        });
        if (res.data.success) {
          setOrders(res.data.orders || []);
        }
      } catch {
        toast.error("Failed to load your orders");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [user, activeSearch, navigate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
  };

  const handleBuyAgain = async (items = []) => {
    let addedCount = 0;
    let lastAddedName = "";
    let lastError = null;

    for (const item of items) {
      const res = await dispatch(
        addToCart({
          productId: item.product,
          quantity: item.quantity || 1,
          color: item.color || null,
          colorCode: item.colorCode || null,
          image: item.image || null,
        }),
      );
      if (addToCart.fulfilled.match(res)) {
        addedCount += 1;
        lastAddedName = item.name;
      } else {
        lastError = res.payload || "Unable to add timepiece to bag";
      }
    }

    if (addedCount > 0) {
      toast.success(
        addedCount === 1
          ? `Added "${lastAddedName}" to your bag`
          : `Added ${addedCount} timepieces to your bag`,
      );
      navigate("/cart");
    } else {
      toast.error(lastError || "Unable to add timepieces to bag");
    }
  };

  const handleLogout = async () => {
    await logout();
    setShowLogoutModal(false);
    toast.success("Signed out successfully");
    navigate("/login", { replace: true });
  };

  const [retryModalData, setRetryModalData] = useState(null);

  const handleRetryClick = async (order) => {
    try {
      const res = await api.get(`/payments/retry-check/${order._id}`);
      if (res.data.success) {
        if (!res.data.allInStock) {
          toast.error(
            "Some items are out of stock. Please review and select available items.",
          );
        }
        setRetryModalData(res.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to retry payment");
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (activeTab === "all") return true;
    if (activeTab === "Shipped") {
      return (
        order.orderStatus === "Shipped" ||
        order.orderStatus === "Out for Delivery"
      );
    }
    return order.orderStatus === activeTab;
  });

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumbs */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-4 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-[11px] text-[#D0C5AF]/70 uppercase tracking-wider">
          <Link to="/" className="hover:text-[#FFE9B0]">
            Home
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <Link to="/profile" className="hover:text-[#FFE9B0]">
            My Account
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <span className="text-[#FFE9B0] font-medium">My Orders</span>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full">
        {/* Page Title Row (Matching Figma) */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 pb-6 border-b border-[#30463B]/50">
          {" "}
          <div>
            <h1 className="text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
              MY ORDERS
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              View and manage your NUVORA purchases.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-widest px-3.5 py-1.5 rounded-sm bg-[#141414] border border-[#30463B]/60 text-[#FFE9B0]">
              {filteredOrders.length}{" "}
              {filteredOrders.length === 1 ? "ORDER" : "ORDERS"}
            </span>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#FFE9B0]/15 hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#0B1713] border border-[#FFE9B0]/50 text-xs font-semibold uppercase tracking-wider transition-all"
            >
              <ArrowLeft size={14} />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </div>

        {/* 2-Column Layout: Left Account Sidebar + Right Orders List */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT ACCOUNT SIDEBAR */}
          <aside className="lg:col-span-3">
            <div className="luxury-panel p-4 space-y-1">
              <Link
                to="/profile"
                className="flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0] transition-colors"
              >
                <User size={15} /> Profile
              </Link>
              <Link
                to="/orders"
                className="flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider bg-[#172A21]/70 text-[#FFE9B0] border-l-2 border-[#FFE9B0] font-semibold"
              >
                <Package size={15} /> My Orders
              </Link>

              <Link
                to="/profile?tab=addresses"
                className="flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0] transition-colors"
              >
                <MapPin size={15} /> Saved Addresses
              </Link>
              <Link
                to="/profile?tab=wallet"
                className="flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0] transition-colors"
              >
                <Wallet size={15} /> My Wallet
              </Link>
              <Link
                to="/profile?tab=referrals"
                className="flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0] transition-colors"
              >
                <Gift size={15} /> Referrals
              </Link>
              <div className="pt-2 mt-2 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider text-red-400/80 hover:bg-red-950/30 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT CONTENT: Filter Tabs + Search + Order Cards */}
          <div className="lg:col-span-9 space-y-6">
            {/* Tabs & Search Row */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#30463B]/40 pb-4">
              <div className="flex flex-wrap items-center gap-5 text-[11px] uppercase tracking-wider font-semibold">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    onClick={() => setActiveTab(tab.value)}
                    className={`pb-2 border-b-2 transition-colors cursor-pointer ${
                      activeTab === tab.value
                        ? "text-[#FFE9B0] border-[#FFE9B0]"
                        : "text-[#D0C5AF]/60 border-transparent hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleSearchSubmit}
                className="relative w-full md:w-64"
              >
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  placeholder="SEARCH ORDERS"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="luxury-input-sm !pl-9 !pr-8 w-full text-xs uppercase tracking-wider"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchInput("");
                      setActiveSearch("");
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                  >
                    <X size={13} />
                  </button>
                )}
              </form>
            </div>

            {/* Orders List */}
            {loading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="luxury-panel h-44 animate-pulse" />
                ))}
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="luxury-panel py-16 px-6 text-center">
                <Package size={40} className="mx-auto text-[#FFE9B0]/40 mb-4" />
                <h3 className="text-base font-heading font-medium text-white mb-1">
                  No Orders Found
                </h3>
                <p className="text-xs text-[#D0C5AF]/70 mb-6">
                  {activeSearch
                    ? `No orders matching "${activeSearch}".`
                    : "No purchases found under this category."}
                </p>
                <Link
                  to="/shop"
                  className="luxury-btn-gold inline-flex items-center gap-2 text-xs"
                >
                  <Watch size={14} /> Explore Vault
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                {filteredOrders.map((order) => {
                  const firstItem = order.items?.[0];
                  const totalQty =
                    order.items?.reduce((sum, i) => sum + i.quantity, 0) || 0;

                  return (
                    <div
                      key={order._id}
                      className="luxury-panel p-5 space-y-4 hover:border-[#FFE9B0]/40 transition-all"
                    >
                      {/* Card Header */}
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#30463B]/40">
                        <div className="flex flex-wrap items-center gap-6 sm:gap-10">
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block">
                              ORDER NUMBER
                            </span>
                            <span className="text-xs font-mono font-bold text-white">
                              {order.orderId}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block">
                              DATE PLACED
                            </span>
                            <span className="text-xs text-white">
                              {new Date(order.createdAt)
                                .toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "long",
                                  year: "numeric",
                                })
                                .toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block">
                              {order.totalAmount === 0 &&
                              order.refundedAmount > 0
                                ? "REFUNDED TOTAL"
                                : "TOTAL"}
                            </span>
                            <span className="text-xs font-bold text-[#FFE9B0]">
                              ₹
                              {(order.totalAmount === 0 &&
                              order.refundedAmount > 0
                                ? order.refundedAmount
                                : order.totalAmount
                              )?.toLocaleString("en-IN")}
                            </span>
                            {order.totalAmount > 0 &&
                              order.refundedAmount > 0 && (
                                <span className="block text-[10px] text-emerald-400 font-mono">
                                  (Refunded: ₹
                                  {order.refundedAmount.toLocaleString("en-IN")}
                                  )
                                </span>
                              )}
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block mb-1">
                            {totalQty} {totalQty === 1 ? "ITEM" : "ITEMS"}
                          </span>
                          <span
                            className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-sm border ${getStatusBadgeClass(
                              order.orderStatus,
                            )}`}
                          >
                            {order.orderStatus}
                          </span>
                        </div>
                      </div>

                      {/* Card Body: All Products & Individual Prices */}
                      {order.items?.length > 0 && (
                        <div className="space-y-3 py-1">
                          {order.items.map((item, idx) => (
                            <div
                              key={item._id || idx}
                              className="flex items-center justify-between gap-4"
                            >
                              <div className="flex items-center gap-4">
                                <div className="w-16 h-16 rounded-sm bg-[#0C0C0C] border border-[#30463B]/50 overflow-hidden shrink-0">
                                  {item.image ? (
                                    <img
                                      src={item.image}
                                      alt={item.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <Watch
                                      size={22}
                                      className="m-auto mt-5 text-gray-600"
                                    />
                                  )}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-[10px] uppercase tracking-widest text-[#D4AF37] font-semibold">
                                      {item.brand}
                                    </span>
                                    {item.itemStatus &&
                                      item.itemStatus !== "Active" && (
                                        <span className="text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded-sm bg-red-950/60 text-red-300 border border-red-500/30">
                                          {item.itemStatus}
                                        </span>
                                      )}
                                  </div>
                                  <h3 className="text-sm font-medium text-white">
                                    {item.name}
                                  </h3>
                                  <p className="text-[11px] text-[#D0C5AF]/70 mt-0.5">
                                    {item.color ? `${item.color} • ` : ""}QTY:{" "}
                                    {item.quantity}
                                  </p>
                                </div>
                              </div>

                              <div className="text-right font-mono text-sm font-semibold text-white shrink-0">
                                ₹
                                {(item.price * item.quantity).toLocaleString(
                                  "en-IN",
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {/* Card Footer: VIEW DETAILS, VIEW INVOICE, BUY AGAIN */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#30463B]/40">
                        <div className="flex items-center gap-2.5">
                          <Link
                            to={`/orders/${order._id}`}
                            className="luxury-btn-outline !py-2 !px-4 text-[11px] uppercase tracking-wider"
                          >
                            VIEW DETAILS
                          </Link>
                          {order.orderStatus !== "Cancelled" &&
                            order.orderStatus !== "Payment Failed" && (
                              <button
                                type="button"
                                onClick={() => generateInvoicePDF(order)}
                                className="luxury-btn-outline !py-2 !px-4 text-[11px] uppercase tracking-wider cursor-pointer"
                              >
                                DOWNLOAD INVOICE
                              </button>
                            )}
                          {(order.orderStatus === "Payment Failed" ||
                            order.paymentStatus === "Failed") && (
                            <button
                              type="button"
                              onClick={() => handleRetryClick(order)}
                              className="luxury-btn-gold !py-2 !px-4 text-[11px] uppercase tracking-wider cursor-pointer"
                            >
                              RETRY PAYMENT
                            </button>
                          )}
                        </div>

                          {firstItem && (
                          <button
                            type="button"
                            onClick={() => handleBuyAgain(order.items)}
                            className="luxury-btn-gold !py-2 !px-5 text-[11px] uppercase tracking-wider cursor-pointer"
                          >
                            BUY AGAIN
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
      <RetryPaymentModal
        retryData={retryModalData}
        onClose={() => setRetryModalData(null)}
      />

      {showLogoutModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mx-auto mb-4">
              <AlertCircle size={24} />
            </div>
            <h3 className="luxury-modal-title !mb-2">CONFIRM LOGOUT</h3>
            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              Are you sure you want to sign out of your NUVORA account?
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="luxury-btn-outline !py-2 !px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="bg-red-500/80 hover:bg-red-600 text-white px-5 py-2 rounded-sm text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Orders;
