import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CheckCircle2, Package, ShoppingBag, Sparkles } from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";

const OrderSuccess = () => {
  const { id } = useParams();
  const location = useLocation();
  const [order, setOrder] = useState(location.state?.order || null);

  useEffect(() => {
    if (!order && id) {
      api
        .get(`/orders/${id}`)
        .then((res) => {
          if (res.data.success) setOrder(res.data.order);
        })
        .catch(() => {});
    }
  }, [id, order]);

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="luxury-panel max-w-lg w-full p-8 sm:p-10 text-center space-y-6 relative overflow-hidden border-[#FFE9B0]/30">
          {/* Decorative Luxury Glow */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-[#FFE9B0]/10 rounded-full blur-3xl pointer-events-none" />

          {/* Success Illustration */}
          <div className="relative mx-auto w-24 h-24 rounded-full bg-emerald-950/70 border-2 border-[#FFE9B0]/60 flex items-center justify-center shadow-lg">
            <CheckCircle2 size={46} className="text-[#FFE9B0]" />
            <Sparkles
              size={18}
              className="text-[#D4AF37] absolute -top-1 -right-1 animate-pulse"
            />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] uppercase tracking-[0.3em] text-[#D4AF37] font-semibold block">
              ACQUISITION CONFIRMED
            </span>
            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-white tracking-wide">
              Thank You For Your Order
            </h1>
            <p className="text-xs text-[#D0C5AF]/80 leading-relaxed max-w-sm mx-auto">
              Your bespoke timepiece is being carefully inspected and prepared
              for armored dispatch by our master horologists.
            </p>
          </div>

          {order && (
            <div className="bg-[#121212] border border-[#30463B]/60 rounded-sm p-4 space-y-2 text-xs text-left">
              <div className="flex justify-between">
                <span className="text-[#D0C5AF]/60">Order ID</span>
                <span className="text-[#FFE9B0] font-mono font-bold">
                  {order.orderId}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#D0C5AF]/60">Payment Method</span>
                <span className="text-white">
                  {order.paymentMethod === "RAZORPAY"
                    ? "Razorpay (Paid Online)"
                    : order.paymentMethod === "WALLET"
                      ? "NUVORA Wallet (Paid)"
                      : "Cash on Delivery (COD)"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#D0C5AF]/60">Total Payable</span>
                <span className="text-white font-bold">
                  ₹{order.totalAmount?.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to={order ? `/orders/${order._id}` : "/orders"}
              className="luxury-btn-gold flex-1 flex items-center justify-center gap-2 py-3 text-xs"
            >
              <Package size={15} />
              <span>View Order Details</span>
            </Link>
            <Link
              to="/shop"
              className="luxury-btn-outline flex-1 flex items-center justify-center gap-2 py-3 text-xs"
            >
              <ShoppingBag size={15} />
              <span>Continue Shopping</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};

export default OrderSuccess;
