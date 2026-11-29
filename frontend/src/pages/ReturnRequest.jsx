import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  Watch,
  CheckCircle2,
  Clock,
  ShieldCheck,
  MapPin,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import api from '../api/axios';

const RETURN_REASONS = [
  'Product damaged',
  'Wrong product received',
  'Product not as expected',
  'Defective / Not working properly',
  'Changed my mind',
  'Other',
];

const RETURN_STEPS = [
  'Return Requested',
  'Approved',
  'Pickup Scheduled',
  'Returned',
  'Refund Processing',
  'Refunded',
];

const ReturnRequest = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedReason, setSelectedReason] = useState('Product damaged');
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        setLoading(true);
           const res = await api.get(`/orders/${id}`);
        if (res.data.success) {
          setOrder(res.data.order);
          // If the order already has a return in progress, show success view
          const returnStatuses = [
            'Return Requested', 'Return Approved', 'Return in Transit',
            'Returned', 'Refund Processing', 'Refunded'
          ];
          if (returnStatuses.includes(res.data.order.orderStatus)) {
            setSubmitted(true);
          }
        }
      } catch {
        toast.error('Order not found');
        navigate('/orders');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, navigate]);

  const handleSubmitReturn = async (e) => {
    e.preventDefault();

    if (selectedReason === 'Other' && additionalDetails.trim().length < 5) {
      toast.error('Please describe your reason in Additional Details (min 5 characters)');
      return;
    }

    const finalReason = additionalDetails.trim()
      ? `${selectedReason} — ${additionalDetails.trim()}`
      : selectedReason;

    setSubmitting(true);
    try {
      const res = await api.patch(`/orders/${id}/return`, {
        reason: finalReason,
      });
      if (res.data.success) {
        setOrder(res.data.order);
        setSubmitted(true);
        toast.success('Return request submitted successfully');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit return request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-xs text-[#D0C5AF]/70">
          Loading return request details...
        </div>
      </div>
    );
  }

  if (!order) return null;

  const activeItems = order.items?.filter((i) => i.itemStatus !== 'Cancelled') || [];
  const deliveredDate = order.deliveredAt ? new Date(order.deliveredAt) : new Date(order.createdAt);
  const lastReturnDate = new Date(deliveredDate);
  lastReturnDate.setDate(lastReturnDate.getDate() + 7);

  // ================= VIEW 2: RETURN REQUEST SUBMITTED (FIGMA DESIGN) =================
  if (submitted) {
    const estimatedPickup = new Date();
    estimatedPickup.setDate(estimatedPickup.getDate() + 2);

    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
        <Navbar />

        <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-14 flex-1 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-[#FFE9B0]/15 border border-[#FFE9B0]/50 flex items-center justify-center text-[#FFE9B0] mb-5">
            <CheckCircle2 size={28} />
          </div>

          <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] uppercase tracking-[0.15em]">
            Return Request Submitted
          </h1>
          <p className="text-xs text-[#D0C5AF]/75 max-w-md mt-3 leading-relaxed">
            Your return request for Order <span className="text-[#FFE9B0] font-mono">#{order.orderId}</span> has been
            submitted successfully. We will review your request and notify you with the next steps.
          </p>
              <p className="text-[11px] text-[#D0C5AF]/60 mt-2">
            Refunds are credited directly to your <span className="text-[#FFE9B0]">NUVORA Wallet</span> after pickup &amp; quality inspection.
          </p>
          {/* Product Summary Card */}
          <div className="luxury-panel p-5 w-full max-w-lg mt-8 flex items-center gap-4 text-left">
            <div className="w-20 h-20 rounded-sm bg-black overflow-hidden shrink-0 border border-[#30463B]/60">
              {activeItems[0]?.image ? (
                <img
                  src={activeItems[0].image}
                  alt={activeItems[0].name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <Watch size={24} className="m-auto mt-6 text-gray-600" />
              )}
            </div>
            <div className="flex-1 space-y-2">
              <p className="text-sm font-medium text-white">
                {activeItems[0]?.name}
                {activeItems.length > 1 ? ` + ${activeItems.length - 1} more` : ''}
              </p>
              <div className="grid grid-cols-2 gap-2 text-[10px] text-[#D0C5AF]/70">
                <div>
                  <span className="block uppercase text-[#D0C5AF]/50">Return Requested On</span>
                  <span className="text-white">
                    {new Date().toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div>
                  <span className="block uppercase text-[#D0C5AF]/50">Estimated Pickup</span>
                  <span className="text-white">
                    {estimatedPickup.toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
              <span className="inline-block text-[9px] uppercase tracking-widest font-bold px-2.5 py-0.5 rounded-sm bg-[#FFE9B0]/15 text-[#FFE9B0] border border-[#FFE9B0]/40">
                Under Review
              </span>
            </div>
          </div>

          {/* Return Progress Bar */}
          <div className="w-full mt-10 pt-8 border-t border-[#30463B]/40">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 mb-6">
              Return Process Timeline
            </p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
              {RETURN_STEPS.map((step, idx) => (
                <div key={step} className="flex flex-col items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                      idx === 0
                        ? 'bg-[#FFE9B0] text-[#0B1713] border-[#FFE9B0]'
                        : 'bg-[#121C18] text-[#D0C5AF]/50 border-[#30463B]'
                    }`}
                  >
                    {idx + 1}
                  </div>
                  <span
                    className={`text-[10px] leading-tight ${
                      idx === 0 ? 'text-[#FFE9B0] font-semibold' : 'text-[#D0C5AF]/60'
                    }`}
                  >
                    {step}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap justify-center gap-3 mt-10">
            <Link to={`/orders/${order._id}`} className="luxury-btn-gold !px-6 text-xs">
              View Order Details
            </Link>
            <Link to="/shop" className="luxury-btn-outline !px-6 text-xs">
              Continue Shopping
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ================= VIEW 1: RETURN REQUEST FORM (FIGMA DESIGN - COD) =================
  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 space-y-6">
        {/* Breadcrumb */}
        <div className="flex flex-wrap items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#D0C5AF]/60">
          <Link to="/" className="hover:text-[#FFE9B0]">Home</Link>
          <ChevronRight size={11} />
          <Link to="/orders" className="hover:text-[#FFE9B0]">My Orders</Link>
          <ChevronRight size={11} />
          <Link to={`/orders/${order._id}`} className="hover:text-[#FFE9B0]">Order Details</Link>
          <ChevronRight size={11} />
          <span className="text-[#FFE9B0]">Return Request</span>
        </div>

        {/* Header */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
            ORDER # <span className="font-mono text-[#FFE9B0]">{order.orderId}</span>
          </h1>
          <p className="text-xs text-[#D0C5AF]/70 mt-1">
            Initiate a return request for your recent Cash on Delivery purchase.
          </p>
        </div>

        <form onSubmit={handleSubmitReturn} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN: Items + Reason */}
          <div className="lg:col-span-7 space-y-6">
            {/* Items */}
            <div className="luxury-panel p-5 space-y-3">
              {activeItems.map((item) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-4 p-3 rounded-sm bg-[#121C18] border border-[#30463B]/40"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-sm bg-black overflow-hidden shrink-0 border border-[#30463B]/50">
                      {item.image ? (
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <Watch size={22} className="m-auto mt-5 text-gray-600" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">{item.name}</p>
                      <p className="text-[11px] text-[#D0C5AF]/70">
                        {item.color ? `${item.color} • ` : ''}Qty: {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-[#FFE9B0]">
                    ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>

            {/* Reason for Return (Radio Options like Figma) */}
            <div className="luxury-panel p-6 space-y-5">
              <h2 className="text-lg font-heading font-medium text-white">
                Reason for Return
              </h2>

              <div className="space-y-3">
                {RETURN_REASONS.map((reason) => (
                  <label
                    key={reason}
                    className={`flex items-center gap-3 p-3 rounded-sm border cursor-pointer transition-colors ${
                      selectedReason === reason
                        ? 'bg-[#172620] border-[#FFE9B0]/60 text-white'
                        : 'bg-[#121C18]/60 border-[#30463B]/40 text-[#D0C5AF]/80 hover:border-[#30463B]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="returnReason"
                      value={reason}
                      checked={selectedReason === reason}
                      onChange={(e) => setSelectedReason(e.target.value)}
                      className="accent-[#FFE9B0]"
                    />
                    <span className="text-xs">{reason}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="luxury-label-sm">
                  Additional Details {selectedReason === 'Other' ? '(Mandatory) *' : '(Optional)'}
                </label>
                <textarea
                  rows={4}
                  value={additionalDetails}
                  onChange={(e) => setAdditionalDetails(e.target.value)}
                  placeholder="Provide any further context that might help process your request faster..."
                  className="luxury-input-sm w-full mt-1 resize-none"
                />
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Return Summary + COD Refund Details + Pickup Address */}
          <div className="lg:col-span-5 space-y-5">
            {/* Return Summary */}
            <div className="luxury-panel p-6 space-y-4">
              <h2 className="text-base font-heading font-medium text-white pb-3 border-b border-[#30463B]/50">
                Return Summary
              </h2>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-[#D0C5AF]/70">Product</span>
                  <span className="text-white font-medium text-right">
                    {activeItems[0]?.name}
                    {activeItems.length > 1 ? ` (+${activeItems.length - 1})` : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#D0C5AF]/70">Order #</span>
                  <span className="font-mono text-white">{order.orderId}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#30463B]/40">
                  <span className="text-[#D0C5AF]/70">Refund Amount</span>
                  <span className="text-base font-bold text-[#FFE9B0]">
                    ₹{order.totalAmount?.toLocaleString('en-IN')}
                  </span>
                </div>
                            <div className="flex justify-between">
                  <span className="text-[#D0C5AF]/70">Refund Method</span>
                  <span className="text-[#FFE9B0] font-semibold uppercase text-[11px]">
                    NUVORA WALLET
                  </span>
                </div>
              </div>
            </div>

            {/* COD Info Card */}
            <div className="luxury-panel p-6 space-y-5 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-[11px]">
                  <Clock size={14} /> Return Window
                </div>
                <p className="text-[#D0C5AF]/75 leading-relaxed">
                  Delivered on{' '}
                  {deliveredDate.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                  . Return window: 7 days from delivery (until{' '}
                  {lastReturnDate.toLocaleDateString('en-IN', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                  ).
                </p>
              </div>

                          <div className="space-y-1 pt-4 border-t border-[#30463B]/40">
                <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-[11px]">
                  <ShieldCheck size={14} /> Refund Details
                </div>
                <p className="text-[#D0C5AF]/75 leading-relaxed">
                  Refund goes back to your <strong className="text-white">NUVORA WALLET</strong> once
                  the timepiece passes quality inspection.
                </p>
                <p className="text-[11px] text-[#D0C5AF]/60">Timeline: 5–7 business days</p>
              </div>

              <div className="space-y-1 pt-4 border-t border-[#30463B]/40">
                <div className="flex items-center gap-2 text-[#FFE9B0] font-semibold uppercase tracking-wider text-[11px]">
                  <MapPin size={14} /> Pickup Address
                </div>
                <p className="text-white font-medium">{order.shippingAddress?.fullName}</p>
                <p className="text-[#D0C5AF]/75">
                  {order.shippingAddress?.streetAddress}, {order.shippingAddress?.city},{' '}
                  {order.shippingAddress?.state} - {order.shippingAddress?.pincode}
                </p>
                <p className="text-[#D0C5AF]/75">Phone: {order.shippingAddress?.phone}</p>
              </div>
            </div>

            {/* Submit & Cancel */}
            <div className="space-y-2.5">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-sm text-xs font-semibold uppercase tracking-[0.15em] luxury-btn-gold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Submitting Request...' : 'Submit Return Request'}
              </button>
              <Link
                to={`/orders/${order._id}`}
                className="w-full py-3 rounded-sm text-xs font-semibold uppercase tracking-[0.15em] luxury-btn-outline flex items-center justify-center gap-2"
              >
                <ArrowLeft size={14} /> Cancel
              </Link>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
};

export default ReturnRequest;