import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ChevronRight,
  Download,
  MapPin,
  Banknote,
  Watch,
  XCircle,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import api from '../api/axios';
import { generateInvoicePDF } from '../utils/invoiceGenerator';

const SHIPPING_STEPS = ['Pending', 'Shipped', 'Out for Delivery', 'Delivered'];
const RETURN_STEPS = [
  'Return Requested',
  'Return Approved',
  'Return in Transit',
  'Returned',
  'Refund Processing',
  'Refunded',
];

const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  // Cancel Modal State (itemId === null means entire order)
  const [cancelModal, setCancelModal] = useState({ open: false, itemId: null, itemName: '' });
  const [cancelReason, setCancelReason] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  // Return Modal State (Mandatory Reason)
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState('');
  const [returnError, setReturnError] = useState('');

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/orders/${id}`);
      if (res.data.success) {
        setOrder(res.data.order);
      }
    } catch {
      toast.error('Order not found');
      navigate('/orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrder();
  }, [id]);

  // Handle Cancel Order / Specific Item
  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    setSubmittingAction(true);
    try {
      const res = await api.patch(`/orders/${id}/cancel`, {
        reason: cancelReason.trim(),
        itemId: cancelModal.itemId,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        setCancelModal({ open: false, itemId: null, itemName: '' });
        setCancelReason('');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Handle Return Request (Mandatory Reason)
  const handleConfirmReturn = async (e) => {
    e.preventDefault();
    if (!returnReason.trim() || returnReason.trim().length < 5) {
      setReturnError('Please provide a valid return reason (minimum 5 characters)');
      return;
    }

    setSubmittingAction(true);
    try {
      const res = await api.patch(`/orders/${id}/return`, {
        reason: returnReason.trim(),
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setOrder(res.data.order);
        setShowReturnModal(false);
        setReturnReason('');
        setReturnError('');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit return request');
    } finally {
      setSubmittingAction(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col">
        <Navbar />
        <div className="flex-1 flex items-center justify-center text-xs text-[#D0C5AF]">
          Loading order details...
        </div>
      </div>
    );
  }

  if (!order) return null;

  const isReturnFlow = RETURN_STEPS.includes(order.orderStatus);
  const currentShippingIdx = SHIPPING_STEPS.indexOf(order.orderStatus);
  const currentReturnIdx = RETURN_STEPS.indexOf(order.orderStatus);

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumbs */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-4 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-xs text-[#D0C5AF]/70 uppercase tracking-wider">
          <Link to="/" className="hover:text-[#FFE9B0]">Home</Link>
          <ChevronRight size={12} className="text-gray-500" />
          <Link to="/orders" className="hover:text-[#FFE9B0]">My Orders</Link>
          <ChevronRight size={12} className="text-gray-500" />
          <span className="text-[#FFE9B0] font-mono">{order.orderId}</span>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full space-y-6">
        {/* Top Header */}
        <div className="luxury-panel p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl sm:text-2xl font-mono font-bold text-[#FFE9B0]">
                {order.orderId}
              </h1>
              <span className="text-[10px] uppercase tracking-wider font-bold px-3 py-1 rounded-full bg-[#FFE9B0]/15 text-[#FFE9B0] border border-[#FFE9B0]/40">
                {order.orderStatus}
              </span>
            </div>
            <p className="text-xs text-[#D0C5AF]/70">
              Placed on{' '}
              {new Date(order.createdAt).toLocaleString('en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              })}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {order.orderStatus !== 'Cancelled' && (
              <button
                type="button"
                onClick={() => generateInvoicePDF(order)}
                className="luxury-btn-gold !py-2.5 !px-4 text-xs flex items-center gap-2 cursor-pointer"
              >
                <Download size={14} /> Download Invoice (PDF)
              </button>
            )}

            {order.orderStatus === 'Pending' && (
              <button
                type="button"
                onClick={() => setCancelModal({ open: true, itemId: null, itemName: '' })}
                className="px-4 py-2.5 rounded-sm bg-red-950/60 hover:bg-red-900/80 text-red-300 border border-red-500/40 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <XCircle size={14} /> Cancel Order
              </button>
            )}

            {order.orderStatus === 'Delivered' && (
              <button
                type="button"
                onClick={() => {
                  setReturnReason('');
                  setReturnError('');
                  setShowReturnModal(true);
                }}
                className="luxury-btn-outline !py-2.5 !px-4 text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw size={14} /> Request Return
              </button>
            )}
          </div>
        </div>

        {/* Return Rejected Notice */}
        {order.orderStatus === 'Return Rejected' && (
          <div className="p-4 rounded-sm bg-red-950/40 border border-red-500/40 flex items-start gap-3">
            <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-red-300">
                Return Request Rejected by Concierge
              </h4>
              <p className="text-xs text-[#D0C5AF]/90 mt-1">
                Reason: <span className="text-white font-medium">{order.returnAdminNote}</span>
              </p>
            </div>
          </div>
        )}

        {/* Progress Stepper (Shipping or Return) */}
        {order.orderStatus !== 'Cancelled' && order.orderStatus !== 'Return Rejected' && (
          <div className="luxury-panel p-6">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37] mb-5 flex items-center gap-2">
              <Truck size={15} />
              <span>{isReturnFlow ? 'Return & Refund Progress' : 'Dispatch & Delivery Status'}</span>
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {(isReturnFlow ? RETURN_STEPS : SHIPPING_STEPS).map((step, index) => {
                const activeIdx = isReturnFlow ? currentReturnIdx : currentShippingIdx;
                const isDone = index <= activeIdx;
                return (
                  <div
                    key={step}
                    className={`p-3 rounded-sm border text-center transition-all ${
                      isDone
                        ? 'bg-[#172A21]/70 border-[#FFE9B0]/60 text-[#FFE9B0]'
                        : 'bg-[#121212] border-[#30463B]/40 text-gray-500'
                    }`}
                  >
                    <div className="flex justify-center mb-1.5">
                      {isDone ? <CheckCircle2 size={16} /> : <Clock size={16} />}
                    </div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider">{step}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: Ordered Items */}
          <div className="lg:col-span-8 space-y-4">
            <div className="luxury-panel p-6 space-y-4">
              <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/40">
                Ordered Timepieces ({order.items?.length})
              </h2>

              <div className="space-y-4">
                {order.items?.map((item) => (
                  <div
                    key={item._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-sm bg-[#121212] border border-[#30463B]/40"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-sm bg-black border border-[#30463B]/50 overflow-hidden shrink-0">
                        {item.image ? (
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                        ) : (
                          <Watch size={24} className="m-auto mt-5 text-gray-600" />
                        )}
                      </div>

                      <div>
                        <span className="text-[10px] uppercase tracking-widest text-[#D4AF37] font-semibold">
                          {item.brand}
                        </span>
                        <Link
                          to={`/product/${item.product}`}
                          className="block text-sm font-medium text-white hover:text-[#FFE9B0]"
                        >
                          {item.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#D0C5AF]/70 mt-1">
                          {item.color && <span>{item.color} Edition</span>}
                          <span>• Qty: {item.quantity}</span>
                          <span>• ₹{item.price?.toLocaleString('en-IN')} each</span>
                        </div>
                        {item.itemStatus !== 'Active' && (
                          <span className="inline-block mt-1.5 text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-red-950/60 text-red-300 border border-red-500/40">
                            {item.itemStatus}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2">
                      <span className="text-sm font-bold text-[#FFE9B0]">
                        ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                      </span>

                      {order.orderStatus === 'Pending' && item.itemStatus === 'Active' && (
                        <button
                          type="button"
                          onClick={() =>
                            setCancelModal({ open: true, itemId: item._id, itemName: item.name })
                          }
                          className="text-[11px] text-red-400 hover:text-red-300 underline cursor-pointer"
                        >
                          Cancel Item
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Shipping & Price Breakdown */}
          <div className="lg:col-span-4 space-y-6">
            {/* Shipping Address */}
            <div className="luxury-panel p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#FFE9B0] pb-2 border-b border-[#30463B]/40">
                <MapPin size={16} />
                <h3 className="text-xs font-semibold uppercase tracking-wider">Shipping Address</h3>
              </div>
              <div className="text-xs text-[#D0C5AF]/80 space-y-1 leading-relaxed">
                <p className="text-white font-semibold">{order.shippingAddress?.fullName}</p>
                <p>{order.shippingAddress?.streetAddress}</p>
                <p>
                  {order.shippingAddress?.city}, {order.shippingAddress?.state} -{' '}
                  {order.shippingAddress?.pincode}
                </p>
                <p className="pt-1">Phone: {order.shippingAddress?.phone}</p>
              </div>
            </div>

            {/* Payment Summary */}
            <div className="luxury-panel p-5 space-y-3">
              <div className="flex items-center gap-2 text-[#FFE9B0] pb-2 border-b border-[#30463B]/40">
                <Banknote size={16} />
                <h3 className="text-xs font-semibold uppercase tracking-wider">Payment Summary</h3>
              </div>
              <div className="space-y-2 text-xs text-[#D0C5AF]/80">
                <div className="flex justify-between">
                  <span>Method</span>
                  <span className="text-white">{order.paymentMethod}</span>
                </div>
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-white">₹{order.subtotal?.toLocaleString('en-IN')}</span>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Savings</span>
                    <span>- ₹{order.discount?.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST (18%)</span>
                  <span className="text-white">₹{order.tax?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="text-white">
                    {order.shippingCharge === 0 ? 'Free' : `₹${order.shippingCharge}`}
                  </span>
                </div>
                <div className="pt-3 border-t border-[#30463B]/50 flex justify-between items-baseline">
                  <span className="text-sm font-semibold text-white">Total</span>
                  <span className="text-lg font-bold text-[#FFE9B0]">
                    ₹{order.totalAmount?.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* CANCEL ORDER / ITEM MODAL */}
      {cancelModal.open && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <h3 className="luxury-modal-title text-red-400">
              {cancelModal.itemId ? `Cancel "${cancelModal.itemName}"?` : 'Cancel Entire Order?'}
            </h3>
            <p className="text-xs text-[#D0C5AF]/70 mb-4">
              Stock will be restored immediately. You may optionally provide a reason below.
            </p>
            <form onSubmit={handleConfirmCancel} className="space-y-4">
              <div>
                <label className="luxury-label-sm">Cancellation Reason (Optional)</label>
                <textarea
                  rows="3"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Changed my mind, ordered different color..."
                  className="luxury-input-sm w-full"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCancelModal({ open: false, itemId: null, itemName: '' })}
                  className="luxury-btn-outline"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="px-4 py-2 rounded-sm bg-red-600 hover:bg-red-500 text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  {submittingAction ? 'Cancelling...' : 'Confirm Cancel'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RETURN REQUEST MODAL (MANDATORY REASON) */}
      {showReturnModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <h3 className="luxury-modal-title">Request Order Return</h3>
            <p className="text-xs text-[#D0C5AF]/70 mb-4">
              Please state the reason for returning this order. Our concierge team will review your request.
            </p>
            <form onSubmit={handleConfirmReturn} className="space-y-4">
              <div>
                <label className="luxury-label-sm">Return Reason *</label>
                <textarea
                  rows="3"
                  value={returnReason}
                  onChange={(e) => {
                    setReturnReason(e.target.value);
                    if (returnError) setReturnError('');
                  }}
                  placeholder="Describe the issue (minimum 5 characters)..."
                  className={`luxury-input-sm w-full ${returnError ? 'luxury-input-error' : ''}`}
                />
                {returnError && <p className="luxury-error-text mt-1">{returnError}</p>}
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowReturnModal(false)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingAction}
                  className="luxury-btn-gold cursor-pointer"
                >
                  {submittingAction ? 'Submitting...' : 'Submit Return Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrderDetails;