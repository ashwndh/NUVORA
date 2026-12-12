import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  MapPin,
  Plus,
  Edit2,
  Check,
  ShieldCheck,
  Truck,
  Banknote,
  ChevronRight,
  Watch,
  Lock,
  Loader2,
  Ticket,
  X,
  Wallet,
} from "lucide-react";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import { fetchCart } from "../redux/slices/cartSlice";
import { useAuth } from "../context/AuthContext";
import { isValidIndianPhone } from "../utils/phoneValidator";

const Checkout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { user, loading: authLoading } = useAuth();
  const { items: rawCartItems, loading: cartLoading } = useSelector(
    (state) => state.cart,
  );

  const storedIds = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("checkoutItemIds") || "[]");
    } catch {
      return [];
    }
  })();
  const selectedCartItemIds =
    location.state?.selectedCartItemIds?.length > 0
      ? location.state.selectedCartItemIds
      : storedIds;

  const items =
    selectedCartItemIds.length > 0
      ? rawCartItems.filter((i) => selectedCartItemIds.includes(i._id))
      : rawCartItems.filter((i) => !i.isProductUnlisted && !i.isOutOfStock);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("COD");
  const [walletBalance, setWalletBalance] = useState(0);
  const [useWallet, setUseWallet] = useState(false);

  // Add/Edit Address Modal States
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState({
    fullName: "",
    phone: "",
    streetAddress: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: false,
  });
  const [addressErrors, setAddressErrors] = useState({});
  const [verifiedPostal, setVerifiedPostal] = useState(null);
  const [cityOptions, setCityOptions] = useState([]);

  // Coupon States
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const fetchCoupons = async () => {
    try {
      const res = await api.get("/coupons");
      if (res.data.success) setAvailableCoupons(res.data.coupons || []);
    } catch {
      // silent
    }
  };

  // Redirect if not logged in
  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      toast.error("Please sign in to proceed with checkout");
      navigate("/login", { state: { from: "/checkout" } });
      return;
    }
    dispatch(fetchCart());
    fetchCoupons();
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
  }, [user, authLoading, dispatch, navigate]);

  // Fetch User Addresses
  const fetchAddresses = async () => {
    try {
      setLoadingAddresses(true);
      const res = await api.get("/users/profile");
      if (res.data.success) {
        setWalletBalance(res.data.user.walletBalance || 0);
        const list = res.data.user.addresses || [];
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) setSelectedAddressId(def._id);
      }
    } catch {
      toast.error("Failed to load delivery addresses");
    } finally {
      setLoadingAddresses(false);
    }
  };

  const [shippingConfig, setShippingConfig] = useState({
    deliveryCharge: 150,
    freeShippingThreshold: 2999,
  });
  const [showWalletConfirmModal, setShowWalletConfirmModal] = useState(false);
  useEffect(() => {
    if (user) fetchAddresses();
  }, [user]);

  // Price Calculations (18% GST, Free Shipping above ₹2999 else ₹150)
  const totalSavings = items.reduce((acc, item) => {
    const reg = item.product?.regularPrice || item.price;
    return acc + (reg > item.price ? (reg - item.price) * item.quantity : 0);
  }, 0);

  const taxAmount = Math.round(subtotal * 0.18);
  const shippingCharge =
    subtotal > shippingConfig.freeShippingThreshold
      ? 0
      : shippingConfig.deliveryCharge;
  const couponDiscount = appliedCoupon
    ? appliedCoupon.type === "percentage"
      ? Math.min(
          Math.round((subtotal * appliedCoupon.value) / 100),
          appliedCoupon.maxDiscount || Infinity,
        )
      : Math.min(appliedCoupon.value, subtotal)
    : 0;
  const finalTotal = Math.max(
    0,
    subtotal + taxAmount + shippingCharge - couponDiscount,
  );
  const canUsePartialWallet = walletBalance > 0 && walletBalance < finalTotal;
  const walletDeduction =
    canUsePartialWallet && useWallet ? Math.min(walletBalance, finalTotal) : 0;
  const payableTotal = Math.max(0, finalTotal - walletDeduction);
  const isCodAllowed = payableTotal <= 60000;
  const exceedsMaxOrderLimit = finalTotal > 500000;

  useEffect(() => {
    if (!canUsePartialWallet && useWallet) {
      setUseWallet(false);
    }
  }, [canUsePartialWallet, useWallet]);

  useEffect(() => {
    if (paymentMethod === "COD" && !isCodAllowed) {
      setPaymentMethod("RAZORPAY");
    }
    if (paymentMethod === "WALLET" && walletBalance < finalTotal) {
      setPaymentMethod("RAZORPAY");
    }
  }, [paymentMethod, isCodAllowed, walletBalance, finalTotal]);

  const handleApplyCouponCode = async (codeToApply) => {
    if (appliedCoupon) {
      toast.error(
        "Only one coupon can be applied per order. Remove the current coupon first.",
      );
      return;
    }
    const clean = (codeToApply || "").trim().toUpperCase();
    if (!clean) {
      toast.error("Please enter a coupon code");
      return;
    }
    try {
      const res = await api.post("/coupons/apply", { code: clean, subtotal });
      if (res.data.success) {
        setAppliedCoupon(res.data.coupon);
        setCouponInput("");
        setShowCouponModal(false);
        toast.success(`Coupon ${res.data.coupon.code} applied!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to apply coupon");
    }
  };

  // Address Modal Handlers
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      fullName: "",
      phone: "",
      streetAddress: "",
      city: "",
      state: "",
      pincode: "",
      isDefault: addresses.length === 0,
    });
    setAddressErrors({});
    setShowAddressModal(true);
  };

  const handleOpenEditAddress = (e, addr) => {
    e.stopPropagation();
    setEditingAddressId(addr._id);
    setAddressForm({
      fullName: addr.fullName,
      phone: addr.phone,
      streetAddress: addr.streetAddress,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    });
    setAddressErrors({});
    setShowAddressModal(true);
  };

  const handleAddressInputChange = (e) => {
    let { name, value } = e.target;
    if (name === "phone") {
      value = value.replace(/\D/g, "").slice(0, 10);
    }
    setAddressForm((prev) => ({ ...prev, [name]: value }));
    if (addressErrors[name]) {
      setAddressErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handlePincodeChange = async (e) => {
    const rawVal = e.target.value.replace(/\D/g, "").slice(0, 6);
    setAddressForm((prev) => ({ ...prev, pincode: rawVal }));
    if (addressErrors.pincode)
      setAddressErrors((prev) => ({ ...prev, pincode: "" }));

    if (rawVal.length === 6 && /^[1-9][0-9]{5}$/.test(rawVal)) {
      try {
        const res = await fetch(
          `https://api.postalpincode.in/pincode/${rawVal}`,
        );
        const data = await res.json();
        if (data?.[0]?.Status === "Success" && data[0].PostOffice?.length > 0) {
          const po = data[0].PostOffice[0];
          const options = [
            ...new Set(
              data[0].PostOffice.flatMap((item) => [
                item.Name,
                item.Block,
                item.District,
              ])
                .filter(Boolean)
                .map((s) => s.trim()),
            ),
          ];
          const detectedCity = options[0] || po.District || po.Name || "";
          const detectedState = po.State || "";
          setCityOptions(options);
          setVerifiedPostal({
            pincode: rawVal,
            city: detectedCity,
            cities: options,
            state: detectedState,
          });
          setAddressForm((prev) => ({
            ...prev,
            city: detectedCity || prev.city,
            state: detectedState || prev.state,
          }));
          setAddressErrors((prev) => ({
            ...prev,
            pincode: "",
            city: "",
            state: "",
          }));
        } else {
          setCityOptions([]);
          setVerifiedPostal(null);
          setAddressErrors((prev) => ({
            ...prev,
            pincode: "Invalid pincode — no location found",
          }));
        }
      } catch {
        setCityOptions([]);
        setVerifiedPostal(null);
      }
    } else {
      setVerifiedPostal(null);
    }
  };

  const validateAddress = () => {
    const errs = {};
    if (!addressForm.fullName.trim()) errs.fullName = "Full name is required";
    if (!isValidIndianPhone(addressForm.phone))
      errs.phone = "Enter a valid Indian 10-digit mobile";
    if (
      !addressForm.streetAddress.trim() ||
      addressForm.streetAddress.trim().length < 5
    )
      errs.streetAddress = "Enter complete street address";
    if (!addressForm.city.trim()) errs.city = "City is required";
    if (!addressForm.state.trim()) errs.state = "State is required";
    if (!/^[1-9][0-9]{5}$/.test(addressForm.pincode))
      errs.pincode = "Enter valid 6-digit pincode";
    if (verifiedPostal && verifiedPostal.pincode === addressForm.pincode) {
      if (
        verifiedPostal.cities?.length > 0 &&
        !verifiedPostal.cities.some(
          (c) => c.toLowerCase() === addressForm.city.trim().toLowerCase(),
        )
      ) {
        errs.city = `City does not match pincode (${verifiedPostal.city})`;
      }
      if (
        verifiedPostal.state &&
        addressForm.state.trim().toLowerCase() !==
          verifiedPostal.state.toLowerCase()
      ) {
        errs.state = `State does not match pincode (${verifiedPostal.state})`;
      }
    }
    setAddressErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!validateAddress()) return;

    try {
      if (editingAddressId) {
        const res = await api.put(
          `/users/address/${editingAddressId}`,
          addressForm,
        );
        if (res.data.success) {
          toast.success("Address updated");
          setAddresses(res.data.addresses || []);
          setSelectedAddressId(editingAddressId);
          setShowAddressModal(false);
        }
      } else {
        const res = await api.post("/users/address", addressForm);
        if (res.data.success) {
          toast.success("New address added");
          const updated = res.data.addresses || [];
          setAddresses(updated);
          const newest = updated[updated.length - 1];
          if (newest) setSelectedAddressId(newest._id);
          setShowAddressModal(false);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save address");
    }
  };

  // Place Order (COD)
  const handlePlaceOrder = async (skipWalletConfirm = false) => {
    if (!selectedAddressId) {
      toast.error("Please select or add a delivery address");
      return;
    }

    if (exceedsMaxOrderLimit) {
      toast.error(
        "Only ₹5,00,000 per order is allowed. Please return to cart and select prioritized products.",
      );
      return;
    }

    if (paymentMethod === "COD" && !isCodAllowed) {
      toast.error(
        "Cash on Delivery is available only for orders up to ₹60,000",
      );
      return;
    }

    if (
      (paymentMethod === "WALLET" || paymentMethod === "COD") &&
      skipWalletConfirm !== true
    ) {
      if (paymentMethod === "WALLET" && walletBalance < finalTotal) {
        toast.error(
          `Insufficient wallet balance. Available: ₹${walletBalance.toLocaleString("en-IN")}`,
        );
        return;
      }
      setShowWalletConfirmModal(true);
      return;
    }

    setPlacingOrder(true);
    try {
      const latestCart = await dispatch(fetchCart()).unwrap();
      const targetIds = items.map((i) => i._id);
      const latestChosen = (latestCart.items || []).filter((i) =>
        targetIds.includes(i._id),
      );
      if (
        latestChosen.length === 0 ||
        latestChosen.some((i) => i.isOutOfStock || i.isProductUnlisted)
      ) {
        toast.error(
          "Some selected items are now unavailable or out of stock. Please review your bag.",
        );
        navigate("/cart");
        return;
      }
      if (paymentMethod === "RAZORPAY") {
        const { data } = await api.post("/payments/create-order", {
          amount: payableTotal,
        });
        if (!data.success) throw new Error("Failed to initialize Razorpay");

        const options = {
          key: data.key,
          amount: data.order.amount,
          currency: data.order.currency,
          name: "NUVORA",
          description: "Haute Horlogerie Acquisition",
          order_id: data.order.id,
          prefill: {
            name: user?.name || "",
            email: user?.email || "",
            contact: user?.phone || "",
          },
          theme: { color: "#FFE9B0" },
          handler: async (response) => {
            try {
              const verifyRes = await api.post("/payments/verify", {
                ...response,
                addressId: selectedAddressId,
                couponCode: appliedCoupon?.code || "",
                cartItemIds: targetIds,
                useWallet: canUsePartialWallet && useWallet,
              });

              if (verifyRes.data.success) {
                sessionStorage.removeItem("checkoutItemIds");
                await dispatch(fetchCart());
                navigate(`/order-success/${verifyRes.data.order._id}`, {
                  state: { order: verifyRes.data.order },
                  replace: true,
                });
              }
            } catch (verifyErr) {
              navigate("/payment-failed", {
                state: {
                  amount: finalTotal,
                  addressId: selectedAddressId,
                  couponCode: appliedCoupon?.code || "",
                  cartItemIds: targetIds,
                  errorReason:
                    verifyErr.response?.data?.message ||
                    "Payment verification failed",
                },
                replace: true,
              });
            }
          },
          modal: {
            ondismiss: async () => {
              const reason =
                "Payment popup was closed before completing the transaction.";
              let failedOrder = null;
              try {
                const failRes = await api.post("/payments/failed", {
                  addressId: selectedAddressId,
                  couponCode: appliedCoupon?.code || "",
                  cartItemIds: targetIds,
                  errorReason: reason,
                });
                failedOrder = failRes.data?.order || null;
                await dispatch(fetchCart());
              } catch {}
              navigate("/payment-failed", {
                state: { errorReason: reason, failedOrder, amount: finalTotal },
                replace: true,
              });
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", async (resp) => {
          const reason = resp.error?.description || "Online payment failed.";
          let failedOrder = null;
          try {
            const failRes = await api.post("/payments/failed", {
              addressId: selectedAddressId,
              couponCode: appliedCoupon?.code || "",
              cartItemIds: targetIds,
              errorReason: reason,
            });
            failedOrder = failRes.data?.order || null;
            await dispatch(fetchCart());
          } catch {}
          navigate("/payment-failed", {
            state: { errorReason: reason, failedOrder, amount: finalTotal },
            replace: true,
          });
        });
        rzp.open();
        return;
      }

      const res = await api.post("/orders", {
        addressId: selectedAddressId,
        paymentMethod,
        couponCode: appliedCoupon?.code || "",
        cartItemIds: targetIds,
        useWallet: canUsePartialWallet && useWallet,
      });

      if (res.data.success) {
        sessionStorage.removeItem("checkoutItemIds");
        await dispatch(fetchCart());
        navigate(`/order-success/${res.data.order._id}`, {
          state: { order: res.data.order },
          replace: true,
        });
      }
    } catch (error) {
      await dispatch(fetchCart());
      toast.error(error.response?.data?.message || "Failed to place order");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (!cartLoading && items.length === 0) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />
        <div className="max-w-xl mx-auto px-4 py-24 text-center flex-1 flex flex-col justify-center items-center">
          <Watch size={44} className="text-[#FFE9B0]/40 mb-4" />
          <h2 className="text-2xl font-heading font-medium text-white uppercase tracking-wider mb-2">
            Your Bag Is Empty
          </h2>
          <p className="text-xs text-[#D0C5AF]/70 mb-6">
            Add luxury timepieces to your bag before proceeding to checkout.
          </p>
          <Link to="/shop" className="luxury-btn-gold">
            Explore Collections
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumbs */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-4 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs text-[#D0C5AF]/70 uppercase tracking-wider">
          <Link to="/" className="hover:text-[#FFE9B0] transition-colors">
            Home
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <Link to="/cart" className="hover:text-[#FFE9B0] transition-colors">
            Bag
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          <span className="text-[#FFE9B0] font-medium">Bespoke Checkout</span>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full">
        <div className="mb-8">
          <span className="text-[11px] uppercase tracking-[0.25em] text-[#D4AF37] font-semibold block mb-1">
            PRIVATE ACQUISITION
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
            Checkout &amp; Dispatch
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT COLUMN: ADDRESS & PAYMENT */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Delivery Address */}
            <div className="luxury-panel space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#30463B]/50">
                <div className="flex items-center gap-2.5">
                  <MapPin className="text-[#FFE9B0]" size={20} />
                  <h2 className="text-base font-heading font-semibold text-[#E5E2E1] uppercase tracking-wider">
                    1. Delivery Address
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleOpenAddAddress}
                  className="luxury-btn-accent !py-1.5 !px-3 text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} /> Add New Address
                </button>
              </div>

              {loadingAddresses ? (
                <div className="py-8 text-center text-xs text-[#D0C5AF]/60">
                  Loading saved addresses...
                </div>
              ) : addresses.length === 0 ? (
                <div className="py-10 text-center border border-dashed border-[#30463B] rounded-sm">
                  <p className="text-xs text-[#D0C5AF]/70 mb-4">
                    No delivery address found. Please add an address to
                    continue.
                  </p>
                  <button
                    type="button"
                    onClick={handleOpenAddAddress}
                    className="luxury-btn-gold text-xs cursor-pointer"
                  >
                    + Add Delivery Address
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => {
                    const isSelected = selectedAddressId === addr._id;
                    return (
                      <div
                        key={addr._id}
                        onClick={() => setSelectedAddressId(addr._id)}
                        className={`p-4 rounded-sm border relative cursor-pointer transition-all flex flex-col justify-between ${
                          isSelected
                            ? "border-[#FFE9B0] bg-[#172A21]/60 ring-1 ring-[#FFE9B0]/40"
                            : "border-[#30463B]/50 bg-[#131313] hover:border-[#FFE9B0]/40"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                  isSelected
                                    ? "border-[#FFE9B0] bg-[#FFE9B0] text-[#131313]"
                                    : "border-gray-500"
                                }`}
                              >
                                {isSelected && (
                                  <Check size={10} strokeWidth={3} />
                                )}
                              </span>
                              <h4 className="font-semibold text-sm text-[#E5E2E1]">
                                {addr.fullName}
                              </h4>
                            </div>
                            {addr.isDefault && (
                              <span className="text-[9px] uppercase font-bold tracking-wider bg-[#FFE9B0]/15 text-[#FFE9B0] border border-[#FFE9B0]/40 px-1.5 py-0.5 rounded-sm">
                                Default
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-[#D0C5AF]/80 leading-relaxed pl-6">
                            {addr.streetAddress},<br />
                            {addr.city}, {addr.state} - {addr.pincode}
                          </p>
                          <p className="text-xs text-[#D0C5AF]/60 mt-2 pl-6">
                            Phone:{" "}
                            <span className="text-[#E5E2E1]">{addr.phone}</span>
                          </p>
                        </div>

                        <div className="flex justify-end pt-3 mt-3 border-t border-[#30463B]/30">
                          <button
                            type="button"
                            onClick={(e) => handleOpenEditAddress(e, addr)}
                            className="text-[11px] text-[#D0C5AF] hover:text-[#FFE9B0] flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 size={11} /> Edit Address
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 2. Payment Method */}
            <div className="luxury-panel space-y-4">
              <div className="flex items-center gap-2.5 pb-4 border-b border-[#30463B]/50">
                <Banknote className="text-[#FFE9B0]" size={20} />
                <h2 className="text-base font-heading font-semibold text-[#E5E2E1] uppercase tracking-wider">
                  2. Payment Method
                </h2>
              </div>

              <div className="space-y-3">
                {/* COD */}
                <div
                  onClick={() => {
                    if (isCodAllowed) setPaymentMethod("COD");
                  }}
                  className={`p-4 rounded-sm border flex items-center justify-between transition-all ${
                    !isCodAllowed
                      ? "border-[#30463B]/30 bg-[#101613] opacity-60 cursor-not-allowed"
                      : paymentMethod === "COD"
                        ? "border-[#FFE9B0] bg-[#172A21]/50 cursor-pointer"
                        : "border-[#30463B]/50 bg-[#121212] hover:border-[#FFE9B0]/40 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center ${
                        paymentMethod === "COD"
                          ? "bg-[#FFE9B0] text-[#131313]"
                          : "border border-gray-500"
                      }`}
                    >
                      {paymentMethod === "COD" && (
                        <Check size={10} strokeWidth={3} />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Cash on Delivery (COD)
                      </p>
                      <p className="text-[11px] text-[#D0C5AF]/70">
                        {isCodAllowed
                          ? "Pay in cash or UPI upon armored courier delivery (up to ₹60,000)"
                          : "Available only for orders up to ₹60,000"}
                      </p>
                    </div>
                  </div>
                  {paymentMethod === "COD" && isCodAllowed && (
                    <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-500/40">
                      Selected
                    </span>
                  )}
                </div>

                {/* NUVORA Wallet */}
                <div
                  onClick={() => {
                    if (walletBalance >= finalTotal) setPaymentMethod("WALLET");
                  }}
                  className={`p-4 rounded-sm border flex items-center justify-between transition-all ${
                    walletBalance < finalTotal
                      ? "border-[#30463B]/30 bg-[#101613] opacity-60 cursor-not-allowed"
                      : paymentMethod === "WALLET"
                        ? "border-[#FFE9B0] bg-[#172A21]/50 cursor-pointer"
                        : "border-[#30463B]/50 bg-[#121212] hover:border-[#FFE9B0]/40 cursor-pointer"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center ${
                        paymentMethod === "WALLET"
                          ? "bg-[#FFE9B0] text-[#131313]"
                          : "border border-gray-500"
                      }`}
                    >
                      {paymentMethod === "WALLET" && (
                        <Check size={10} strokeWidth={3} />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white flex items-center gap-2">
                        <Wallet size={14} className="text-[#FFE9B0]" /> NUVORA
                        Wallet
                      </p>
                      <p className="text-[11px] text-[#D0C5AF]/70">
                        Available Balance:{" "}
                        <strong className="text-[#FFE9B0] font-mono">
                          ₹{walletBalance.toLocaleString("en-IN")}
                        </strong>
                        {walletBalance < finalTotal
                          ? " (Insufficient balance)"
                          : ""}
                      </p>
                    </div>
                  </div>
                  {paymentMethod === "WALLET" && (
                    <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-500/40">
                      Selected
                    </span>
                  )}
                </div>

                {/* Partial Wallet Balance Checkbox (when wallet > 0 but < finalTotal) */}
                {canUsePartialWallet && (
                  <label className="p-3.5 rounded-sm border border-[#FFE9B0]/40 bg-[#141E19] flex items-center justify-between gap-3 cursor-pointer hover:border-[#FFE9B0]/70 transition-colors">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={useWallet}
                        onChange={(e) => setUseWallet(e.target.checked)}
                        className="w-4 h-4 accent-[#FFE9B0] cursor-pointer"
                      />
                      <div>
                        <p className="text-xs font-semibold text-[#FFE9B0]">
                          Use Wallet Balance (₹
                          {walletBalance.toLocaleString("en-IN")})
                        </p>
                        <p className="text-[11px] text-[#D0C5AF]/70">
                          Deduct ₹{walletBalance.toLocaleString("en-IN")} from
                          your order total and pay the remaining ₹
                          {(finalTotal - walletBalance).toLocaleString("en-IN")}{" "}
                          via {isCodAllowed ? "Razorpay or COD" : "Razorpay"}.
                        </p>
                      </div>
                    </div>
                    {useWallet && (
                      <span className="text-xs font-mono font-bold text-emerald-400 shrink-0">
                        - ₹{walletDeduction.toLocaleString("en-IN")}
                      </span>
                    )}
                  </label>
                )}

                {/* Razorpay Online Payment */}
                <div
                  onClick={() => setPaymentMethod("RAZORPAY")}
                  className={`p-4 rounded-sm border flex items-center justify-between cursor-pointer transition-all ${
                    paymentMethod === "RAZORPAY"
                      ? "border-[#FFE9B0] bg-[#172A21]/50"
                      : "border-[#30463B]/50 bg-[#121212] hover:border-[#FFE9B0]/40"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center ${
                        paymentMethod === "RAZORPAY"
                          ? "bg-[#FFE9B0] text-[#131313]"
                          : "border border-gray-500"
                      }`}
                    >
                      {paymentMethod === "RAZORPAY" && (
                        <Check size={10} strokeWidth={3} />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Razorpay (UPI / Card / NetBanking)
                      </p>
                      <p className="text-[11px] text-[#D0C5AF]/70">
                        Instant &amp; secure online payment via Razorpay
                      </p>
                    </div>
                  </div>
                  {paymentMethod === "RAZORPAY" && (
                    <span className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded bg-emerald-950/70 text-emerald-300 border border-emerald-500/40">
                      Selected
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: ORDER SUMMARY */}
          <div className="lg:col-span-5">
            <div className="luxury-panel p-6 sticky top-28 space-y-5">
              <h2 className="text-sm font-heading font-semibold uppercase tracking-widest text-[#FFE9B0] pb-4 border-b border-[#30463B]/50">
                Order Summary ({items.length}{" "}
                {items.length === 1 ? "Item" : "Items"})
              </h2>

              {/* Items List */}
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center gap-3 p-2.5 rounded-sm bg-[#121212] border border-[#30463B]/40"
                  >
                    <div className="w-14 h-14 rounded-sm bg-[#0C0C0C] overflow-hidden shrink-0 border border-[#30463B]/40">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.product?.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Watch
                          size={20}
                          className="m-auto mt-4 text-gray-600"
                        />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">
                        {item.product?.brand}
                      </p>
                      <h4 className="text-xs font-medium text-white truncate">
                        {item.product?.name}
                      </h4>
                      <div className="flex items-center gap-2 text-[11px] text-[#D0C5AF]/70 mt-0.5">
                        {item.color && <span>{item.color}</span>}
                        <span>• Qty: {item.quantity}</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-[#FFE9B0]">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="space-y-2.5 pt-4 border-t border-[#30463B]/50 text-xs text-[#D0C5AF]/80">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-white font-medium">
                    ₹{subtotal.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>Estimated GST (18%)</span>
                  <span className="text-emerald-400 font-medium">
                    + ₹{taxAmount.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Armored Insured Shipping</span>
                  {shippingCharge === 0 ? (
                    <span className="text-emerald-400 font-medium">
                      Complimentary (Free)
                    </span>
                  ) : (
                    <span className="text-emerald-400 font-medium">
                      + ₹{shippingCharge}
                    </span>
                  )}
                </div>
                {shippingCharge > 0 && (
                  <p className="text-[10px] text-[#D0C5AF]/60 italic">
                    Free insured shipping on orders above ₹2,999
                  </p>
                )}

                {appliedCoupon && couponDiscount > 0 && (
                  <div className="flex justify-between items-center text-red-400 pt-1">
                    <span className="flex items-center gap-1.5">
                      <Ticket size={13} />
                      <span>Coupon ({appliedCoupon.code})</span>
                    </span>
                    <span>- ₹{couponDiscount.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>

              {/* Add / Remove Coupon Trigger (Figma Style) */}
              <div className="pt-2">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between px-3 py-2 rounded-sm bg-emerald-950/30 border border-emerald-500/30 text-xs">
                    <div className="flex items-center gap-2 text-emerald-300">
                      <Ticket size={14} />
                      <span className="font-mono font-semibold">
                        {appliedCoupon.code}
                      </span>
                      <span className="text-[11px] text-emerald-400/80">
                        Applied
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        toast.success("Coupon removed");
                      }}
                      className="text-red-400 hover:text-red-300 text-[11px] uppercase tracking-wider font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowCouponModal(true)}
                    className="w-full py-2.5 px-4 rounded-sm border border-[#FFE9B0]/40 bg-[#141E19] hover:bg-[#1B2B24] text-[#FFE9B0] text-xs font-semibold uppercase tracking-widest flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Ticket size={14} />
                    <span>Add Coupon</span>
                  </button>
                )}
              </div>

              {walletDeduction > 0 && (
                <div className="pt-3 border-t border-[#30463B]/40 flex justify-between items-center text-xs">
                  <span className="text-emerald-300">
                    Wallet Balance Applied
                  </span>
                  <span className="font-mono font-semibold text-emerald-400">
                    - ₹{walletDeduction.toLocaleString("en-IN")}
                  </span>
                </div>
              )}

              <div className="pt-4 border-t border-[#30463B]/60 flex justify-between items-baseline">
                <span className="text-sm font-medium uppercase tracking-wider text-white">
                  {walletDeduction > 0 ? "Payable Total" : "Final Total"}
                </span>
                <span className="text-2xl font-bold text-[#FFE9B0]">
                  ₹{payableTotal.toLocaleString("en-IN")}
                </span>
              </div>

              {exceedsMaxOrderLimit && (
                <div className="p-3 rounded-sm bg-amber-950/50 border border-amber-500/40 text-amber-200 text-[11px] leading-relaxed">
                  Only ₹5,00,000 per order is allowed. Please return to{" "}
                  <button
                    type="button"
                    onClick={() => navigate("/cart")}
                    className="underline text-[#FFE9B0] font-semibold cursor-pointer"
                  >
                    Cart
                  </button>{" "}
                  to select prioritized products within ₹5,00,000.
                </div>
              )}

              <button
                type="button"
                disabled={
                  placingOrder || items.length === 0 || exceedsMaxOrderLimit
                }
                onClick={handlePlaceOrder}

                className="w-full py-4 rounded-sm text-xs font-semibold uppercase tracking-[0.15em] luxury-btn-primary flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {placingOrder ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Confirming Acquisition...</span>
                  </>
                ) : (
                  <>
                    <Lock size={14} />
                    <span>
                      {paymentMethod === "RAZORPAY"
                        ? `Pay ₹${payableTotal.toLocaleString("en-IN")} Online (Razorpay)`
                        : paymentMethod === "WALLET"
                          ? "Pay & Place Order (NUVORA Wallet)"
                          : "Place Order (Cash on Delivery)"}
                    </span>
                  </>
                )}
              </button>

              <div className="space-y-1.5 pt-3 border-t border-[#30463B]/40 text-[11px] text-[#D0C5AF]/60">
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-[#FFE9B0]" />
                  <span>100% Authentic Certified Timepieces</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck size={14} className="text-[#FFE9B0]" />
                  <span>Insured Doorstep Delivery Across India</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ADD / EDIT ADDRESS MODAL */}
      {showAddressModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box">
            <h3 className="luxury-modal-title">
              {editingAddressId ? "EDIT ADDRESS" : "ADD NEW ADDRESS"}
            </h3>
            <form onSubmit={handleSaveAddress} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="luxury-label-sm">Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    maxLength={30}
                    value={addressForm.fullName}
                    onChange={handleAddressInputChange}
                    className={`luxury-input-sm ${addressErrors.fullName ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.fullName && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.fullName}
                    </p>
                  )}
                </div>
                <div>
                  <label className="luxury-label-sm">Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    maxLength={10}
                    value={addressForm.phone}
                    onChange={handleAddressInputChange}
                    className={`luxury-input-sm ${addressErrors.phone ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.phone && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="luxury-label-sm">Street Address *</label>
                <input
                  type="text"
                  name="streetAddress"
                  maxLength={100}
                  value={addressForm.streetAddress}
                  onChange={handleAddressInputChange}
                  className={`luxury-input-sm ${addressErrors.streetAddress ? "luxury-input-error" : ""}`}
                />
                {addressErrors.streetAddress && (
                  <p className="luxury-error-text mt-1">
                    {addressErrors.streetAddress}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="luxury-label-sm">City *</label>
                  {cityOptions.length > 0 ? (
                    <select
                      name="city"
                      value={addressForm.city}
                      onChange={handleAddressInputChange}
                      className={`luxury-input-sm ${addressErrors.city ? "luxury-input-error" : ""}`}
                    >
                      {cityOptions.map((c) => (
                        <option key={c} value={c} className="bg-[#0B1713]">
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      name="city"
                      value={addressForm.city}
                      onChange={handleAddressInputChange}
                      className={`luxury-input-sm ${addressErrors.city ? "luxury-input-error" : ""}`}
                    />
                  )}
                  {addressErrors.city && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.city}
                    </p>
                  )}
                </div>
                <div>
                  <label className="luxury-label-sm">State *</label>
                  <input
                    type="text"
                    name="state"
                    value={addressForm.state}
                    onChange={handleAddressInputChange}
                    className={`luxury-input-sm ${addressErrors.state ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.state && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.state}
                    </p>
                  )}
                </div>
                <div>
                  <label className="luxury-label-sm">Pincode *</label>
                  <input
                    type="text"
                    name="pincode"
                    maxLength={6}
                    value={addressForm.pincode}
                    onChange={handlePincodeChange}
                    className={`luxury-input-sm ${addressErrors.pincode ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.pincode && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.pincode}
                    </p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 pt-2 cursor-pointer text-xs text-[#D0C5AF]">
                <input
                  type="checkbox"
                  checked={addressForm.isDefault}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      isDefault: e.target.checked,
                    })
                  }
                  className="rounded accent-[#FFE9B0]"
                />
                Set as default delivery address
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" className="luxury-btn-gold">
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* APPLY COUPON MODAL */}
      {showCouponModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md w-full space-y-5">
            <div className="flex items-start justify-between border-b border-[#30463B]/50 pb-4">
              <div>
                <h3 className="text-lg font-heading font-semibold uppercase tracking-[0.15em] text-[#FFE9B0]">
                  Apply Coupon
                </h3>
                <p className="text-[11px] text-[#D0C5AF]/70 mt-1">
                  Enter a valid coupon code to receive your discount
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCouponModal(false)}
                className="text-[#D0C5AF]/60 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Manual Code Input */}
            <div>
              <label className="luxury-label-sm">Coupon Code</label>
              <div className="flex gap-2 mt-1">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="ENTER CODE"
                  className="luxury-input-sm flex-1 font-mono uppercase tracking-wider"
                />
                <button
                  type="button"
                  onClick={() => handleApplyCouponCode(couponInput)}
                  className="luxury-btn-gold !px-5 text-xs uppercase tracking-wider cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Available Offers (% and Flat Non-% Discounts) */}
            <div className="space-y-3">
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 font-semibold">
                Available Offers
              </p>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {availableCoupons.length === 0 ? (
                  <p className="text-xs text-[#D0C5AF]/50 text-center py-6">
                    No active coupons available right now.
                  </p>
                ) : (
                  availableCoupons.map((coupon) => {
                    const eligible = subtotal >= (coupon.minOrder || 0);
                    return (
                      <div
                        key={coupon._id || coupon.code}
                        className={`p-3.5 rounded-sm border flex items-center justify-between gap-3 transition-colors ${
                          eligible
                            ? "bg-[#121C18] border-[#30463B]/70 hover:border-[#FFE9B0]/40"
                            : "bg-[#101613] border-[#30463B]/30 opacity-60"
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#FFE9B0] tracking-wider">
                              {coupon.code}
                            </span>
                            <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-[#FFE9B0]/10 text-[#FFE9B0] border border-[#FFE9B0]/30">
                              {coupon.type === "percentage"
                                ? `${coupon.value}% OFF`
                                : `₹${coupon.value} OFF`}
                            </span>
                          </div>
                          <p className="text-xs text-white font-medium">
                            {coupon.description ||
                              (coupon.type === "percentage"
                                ? `${coupon.value}% OFF${coupon.maxDiscount ? ` up to ₹${coupon.maxDiscount.toLocaleString("en-IN")}` : ""}`
                                : `Flat ₹${coupon.value.toLocaleString("en-IN")} OFF`)}
                          </p>
                          <p className="text-[10px] text-[#D0C5AF]/60">
                            Min order: ₹
                            {(coupon.minOrder || 0).toLocaleString("en-IN")} •
                            Expires{" "}
                            {new Date(coupon.expiryDate).toLocaleDateString(
                              "en-IN",
                            )}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={!eligible}
                          onClick={() => handleApplyCouponCode(coupon.code)}
                          className={`px-3 py-1.5 rounded-sm text-[10px] font-semibold uppercase tracking-wider border transition-colors shrink-0 ${
                            eligible
                              ? "border-[#FFE9B0]/50 text-[#FFE9B0] hover:bg-[#FFE9B0] hover:text-[#0B1713] cursor-pointer"
                              : "border-gray-700 text-gray-500 cursor-not-allowed"
                          }`}
                        >
                          Apply
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <p className="text-[10px] text-center text-[#D0C5AF]/50 pt-2 border-t border-[#30463B]/40">
              Only one coupon can be applied per order
            </p>
          </div>
        </div>
      )}

      {/* Order Confirmation Modal (Wallet & COD) */}
      {showWalletConfirmModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md space-y-5">
            <div className="text-center space-y-1.5">
              <h3 className="luxury-modal-title !mb-1">
                {paymentMethod === "WALLET"
                  ? "CONFIRM WALLET PAYMENT"
                  : "CONFIRM COD ORDER"}
              </h3>
              <p className="text-xs text-[#D0C5AF]/75">
                {paymentMethod === "WALLET"
                  ? "Please confirm deducting the order amount from your NUVORA Wallet."
                  : "Please confirm placing your Cash on Delivery order."}
              </p>
            </div>

            <div className="p-4 rounded-sm bg-[#0B1713] border border-[#30463B]/60 space-y-2.5 text-xs">
              {paymentMethod === "WALLET" ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#D0C5AF]/70">
                      Available Wallet Balance
                    </span>
                    <span className="font-mono text-white">
                      ₹{walletBalance.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#D0C5AF]/70">Order Total</span>
                    <span className="font-mono font-bold text-[#FFE9B0]">
                      - ₹{finalTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[#30463B]/50 flex justify-between font-semibold">
                    <span className="text-[#D0C5AF]">Remaining Balance</span>
                    <span className="font-mono text-emerald-400">
                      ₹
                      {Math.max(0, walletBalance - finalTotal).toLocaleString(
                        "en-IN",
                      )}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#D0C5AF]/70">Payment Method</span>
                    <span className="text-white font-medium">
                      Cash on Delivery (COD)
                    </span>
                  </div>
                  {walletDeduction > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#D0C5AF]/70">Wallet Deducted</span>
                      <span className="font-mono text-emerald-400">
                        - ₹{walletDeduction.toLocaleString("en-IN")}
                      </span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-[#30463B]/50 flex justify-between font-semibold">
                    <span className="text-[#D0C5AF]">Payable on Delivery</span>
                    <span className="font-mono text-[#FFE9B0]">
                      ₹{payableTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setShowWalletConfirmModal(false)}
                className="luxury-btn-outline !py-2 !px-4 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowWalletConfirmModal(false);
                  handlePlaceOrder(true);
                }}
                className="luxury-btn-gold !py-2 !px-5 text-xs font-semibold"
              >
                {paymentMethod === "WALLET" ? "Confirm & Pay" : "Confirm Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default Checkout;
