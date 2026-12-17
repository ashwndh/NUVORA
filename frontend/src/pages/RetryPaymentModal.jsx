import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X, AlertTriangle, Check, Lock } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

export const openRazorpayForRetry = async ({
  orderId,
  orderNumber,
  amount,
  selectedItemIds,
  useWallet = false,
  user,
  navigate,
  onSuccess,
}) => {
  const { data } = await api.post("/payments/create-order", { amount });
  if (!data.success) throw new Error("Failed to initialize Razorpay");

  const options = {
    key: data.key,
    amount: data.order.amount,
    currency: data.order.currency,
    name: "NUVORA",
    description: `Retry Payment #${orderNumber}`,
    order_id: data.order.id,
    prefill: {
      name: user?.name || "",
      email: user?.email || "",
      contact: user?.phone || "",
    },
    theme: { color: "#FFE9B0" },
    handler: async (response) => {
      try {
                const verifyRes = await api.post("/payments/retry-verify", {
          orderId,
          selectedItemIds,
          useWallet,
          ...response,
        });
        if (verifyRes.data.success) {
          toast.success("Payment successful! Order confirmed.");
          if (onSuccess) onSuccess(verifyRes.data.order);
          navigate(`/order-success/${verifyRes.data.order._id}`, {
            state: { order: verifyRes.data.order },
            replace: true,
          });
        }
      } catch (err) {
        toast.error(
          err.response?.data?.message || "Payment verification failed",
        );
      }
    },
  };

  options.modal = {
    ondismiss: () => {
      navigate("/payment-failed", {
        state: {
          errorReason:
            "Payment popup was closed before completing the transaction.",
          amount,
          failedOrder: {
            _id: orderId,
            orderId: orderNumber,
            totalAmount: amount,
            items: selectedItemIds.map((id) => ({ _id: id })),
          },
        },
        replace: true,
      });
    },
  };

  const rzp = new window.Razorpay(options);
  rzp.on("payment.failed", (resp) => {
    const reason = resp.error?.description || "Online payment failed.";
    try {
      rzp.close();
    } catch {}
    navigate("/payment-failed", {
      state: {
        errorReason: reason,
        amount,
        failedOrder: {
          _id: orderId,
          orderId: orderNumber,
          totalAmount: amount,
          items: selectedItemIds.map((id) => ({ _id: id })),
        },
      },
      replace: true,
    });
  });
  rzp.open();
};

const RetryPaymentModal = ({ retryData, onClose, onSuccess }) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [selectedIds, setSelectedIds] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("RAZORPAY");
  const [useWallet, setUseWallet] = useState(false);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (retryData?.items) {
      setSelectedIds(
        retryData.items.filter((i) => i.inStock).map((i) => i._id),
      );
      setPaymentMethod("RAZORPAY");
      setUseWallet(false);
    }
  }, [retryData]);

  if (!retryData) return null;

  const selectedItems = (retryData.items || []).filter((i) =>
    selectedIds.includes(i._id),
  );
  const subtotal = selectedItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0,
  );
  const tax = Math.round(subtotal * 0.18);
  const threshold = retryData.shippingConfig?.freeShippingThreshold ?? 2999;
  const charge = retryData.shippingConfig?.deliveryCharge ?? 150;
  const shippingCharge = subtotal > threshold || subtotal === 0 ? 0 : charge;
  const coupon = retryData.coupon;
  let couponDiscount = 0;
  if (coupon && subtotal >= (coupon.minOrder || 0) && subtotal > 0) {
    couponDiscount =
      coupon.type === "percentage"
        ? Math.min(
            Math.round((subtotal * coupon.value) / 100),
            coupon.maxDiscount || Infinity,
          )
        : Math.min(coupon.value, subtotal);
  } else if (
    !coupon &&
    selectedIds.length === (retryData.items || []).length &&
    subtotal > 0
  ) {
    couponDiscount = retryData.couponDiscount || 0;
  }
  const finalTotal = Math.max(
    0,
    subtotal + tax + shippingCharge - couponDiscount,
  );
   const walletBalance = retryData.walletBalance || 0;
  const canUsePartialWallet = walletBalance > 0 && walletBalance < finalTotal;
  const walletDeduction =
    canUsePartialWallet && useWallet ? Math.min(walletBalance, finalTotal) : 0;
  const payableTotal = Math.max(0, finalTotal - walletDeduction);
  const toggleItem = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handlePayNow = async () => {
    if (selectedIds.length === 0 || finalTotal <= 0) {
      toast.error("Please select at least one in-stock item");
      return;
    }

    if (paymentMethod === "WALLET" && walletBalance < finalTotal) {
      toast.error(
        `Insufficient wallet balance. Available: ₹${walletBalance.toLocaleString("en-IN")}`,
      );
      return;
    }

    try {
      setPaying(true);
      if (paymentMethod === "RAZORPAY") {
        await openRazorpayForRetry({
          orderId: retryData.orderId,
          orderNumber: retryData.orderNumber,
          amount: payableTotal,
          selectedItemIds: selectedIds,
          useWallet: canUsePartialWallet && useWallet,
          user,
          navigate,
          onSuccess: (updated) => {
            if (onSuccess) onSuccess(updated);
            onClose();
          },
        });
      } else {
        const res = await api.post("/payments/retry-complete", {
          orderId: retryData.orderId,
          selectedItemIds: selectedIds,
          paymentMethod,
          useWallet:
            paymentMethod === "COD" && canUsePartialWallet && useWallet,
        });
        if (res.data.success) {
          toast.success(res.data.message || "Order confirmed!");
          if (onSuccess) onSuccess(res.data.order);
          onClose();
          navigate(`/order-success/${res.data.order._id}`, {
            state: { order: res.data.order },
            replace: true,
          });
        }
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Unable to complete payment");
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="luxury-modal-backdrop">
      <div className="luxury-modal-box max-w-lg w-full space-y-4">
        <div className="flex items-center justify-between border-b border-[#30463B]/50 pb-3">
          <h3 className="luxury-modal-title !mb-0">
            RETRY PAYMENT — #{retryData.orderNumber}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-[#D0C5AF]/60 hover:text-white cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {!retryData.allInStock && (
          <div className="p-3 rounded-sm bg-amber-950/30 border border-amber-500/40 flex items-start gap-2.5 text-xs text-amber-200">
            <AlertTriangle
              size={16}
              className="shrink-0 mt-0.5 text-[#FFE9B0]"
            />
            <span>
              Some item(s) in this order are currently out of stock. Uncheck
              unavailable items and tick the available items you wish to
              purchase.
            </span>
          </div>
        )}

        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {retryData.items.map((item) => {
            const checked = selectedIds.includes(item._id);
            return (
              <div
                key={item._id}
                onClick={() => item.inStock && toggleItem(item._id)}
                className={`p-3 rounded-sm border flex items-center justify-between gap-3 transition-colors ${
                  !item.inStock
                    ? "bg-[#121212]/60 border-red-500/30 opacity-60 cursor-not-allowed"
                    : checked
                      ? "bg-[#172A21]/60 border-[#FFE9B0]/60 cursor-pointer"
                      : "bg-[#0B1713] border-[#30463B]/50 cursor-pointer"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-4 h-4 rounded-sm border flex items-center justify-center shrink-0 ${
                      !item.inStock
                        ? "border-red-500/50 bg-red-950/30"
                        : checked
                          ? "bg-[#FFE9B0] border-[#FFE9B0] text-[#0B1713]"
                          : "border-[#D0C5AF]/40"
                    }`}
                  >
                    {checked && item.inStock && (
                      <Check size={12} strokeWidth={3} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">
                      {item.name}
                    </p>
                    <p className="text-[10px] text-[#D0C5AF]/70">
                      Qty: {item.quantity} • ₹
                      {item.price.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-sm shrink-0 ${
                    item.inStock
                      ? "bg-emerald-950/60 text-emerald-300 border border-emerald-500/30"
                      : "bg-red-950/60 text-red-300 border border-red-500/30"
                  }`}
                >
                  {item.inStock ? "In Stock" : "Out of Stock"}
                </span>
              </div>
            );
          })}
        </div>

        {/* Payment Method Selector */}
        <div className="space-y-2">
          <p className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/70 font-semibold">
            Select Payment Method
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  {[
              { id: "RAZORPAY", label: "Razorpay Online", disabled: false },
              {
                id: "WALLET",
                label: `Wallet (₹${walletBalance.toLocaleString("en-IN")})`,
                disabled: walletBalance < finalTotal || useWallet,
              },
              {
                id: "COD",
                label: "Cash on Delivery",
                disabled: payableTotal > 60000,
              },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={m.disabled}
                onClick={() => !m.disabled && setPaymentMethod(m.id)}
                className={`p-2.5 rounded-sm border text-center font-medium transition-colors ${
                  m.disabled
                    ? "bg-[#0B1713]/50 border-[#30463B]/30 text-[#D0C5AF]/40 cursor-not-allowed"
                    : paymentMethod === m.id
                      ? "bg-[#FFE9B0]/15 border-[#FFE9B0] text-[#FFE9B0] cursor-pointer"
                      : "bg-[#0B1713] border-[#30463B]/60 text-[#D0C5AF]/80 hover:border-[#FFE9B0]/40 cursor-pointer"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {canUsePartialWallet && (
            <label className="p-3 rounded-sm border border-[#FFE9B0]/40 bg-[#141E19] flex items-center justify-between gap-3 cursor-pointer hover:border-[#FFE9B0]/70 transition-colors">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={useWallet}
                  onChange={(e) => {
                    setUseWallet(e.target.checked);
                    if (e.target.checked && paymentMethod === "WALLET") {
                      setPaymentMethod("RAZORPAY");
                    }
                  }}
                  className="w-4 h-4 accent-[#FFE9B0] cursor-pointer"
                />
                <div>
                  <p className="text-xs font-semibold text-[#FFE9B0]">
                    Use Wallet Balance (₹{walletBalance.toLocaleString("en-IN")})
                  </p>
                  <p className="text-[11px] text-[#D0C5AF]/70">
                    Deduct ₹{walletBalance.toLocaleString("en-IN")} and pay remaining ₹
                    {(finalTotal - walletBalance).toLocaleString("en-IN")} via{" "}
                    {finalTotal - walletBalance <= 60000
                      ? "Razorpay or COD"
                      : "Razorpay"}
                    .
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

          {payableTotal > 60000 && (
            <p className="text-[10px] text-[#D0C5AF]/60">
              Cash on Delivery is available only for orders up to ₹60,000.
            </p>
          )}
        </div>

        <div className="p-3 rounded-sm bg-[#0B1713] border border-[#30463B]/60 space-y-1 text-xs">
          <div className="flex justify-between text-[#D0C5AF]/75">
            <span>Subtotal</span>
            <span>₹{subtotal.toLocaleString("en-IN")}</span>
          </div>

          {couponDiscount > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Coupon ({retryData.couponCode || "Applied"})</span>
              <span>- ₹{couponDiscount.toLocaleString("en-IN")}</span>
            </div>
          )}
          <div className="flex justify-between text-[#D0C5AF]/75">
            <span>GST (18%) + Shipping</span>
            <span>₹{(tax + shippingCharge).toLocaleString("en-IN")}</span>
          </div>
          {walletDeduction > 0 && (
            <div className="flex justify-between text-emerald-400">
              <span>Wallet Balance Used</span>
              <span>- ₹{walletDeduction.toLocaleString("en-IN")}</span>
            </div>
          )}
          <div className="flex justify-between font-bold text-[#FFE9B0] pt-1.5 border-t border-[#30463B]/40 text-sm">
            <span>{walletDeduction > 0 ? "Payable Total" : "Total Payable"}</span>
            <span>₹{payableTotal.toLocaleString("en-IN")}</span>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="luxury-btn-outline !py-2 !px-4 text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={paying || selectedIds.length === 0}
            onClick={handlePayNow}
            className="luxury-btn-gold !py-2 !px-5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
          >
            <Lock size={13} />
            {paying
              ? "Processing..."
              : paymentMethod === "COD"
                ? `Confirm COD (₹${payableTotal.toLocaleString("en-IN")})`
                : `Pay ₹${payableTotal.toLocaleString("en-IN")}`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RetryPaymentModal;
