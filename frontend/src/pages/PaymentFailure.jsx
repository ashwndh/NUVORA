import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { XCircle, RotateCcw, ShoppingBag, ArrowLeft, Loader2 } from 'lucide-react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import api from '../api/axios';
import { fetchCart } from '../redux/slices/cartSlice';
import { useAuth } from '../context/AuthContext';
import RetryPaymentModal, { openRazorpayForRetry } from './RetryPaymentModal';

const PaymentFailure = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const [retrying, setRetrying] = useState(false);
  const [retryModalData, setRetryModalData] = useState(null);

  const {
    amount = 0,
    failedOrder = null,
    errorReason = 'Your online transaction could not be completed or was cancelled.',
  } = location.state || {};

    const handleRetryPayment = async () => {
    setRetrying(true);
    try {
      let targetOrderId = failedOrder?._id;
      if (!targetOrderId) {
        const ordersRes = await api.get('/orders/my-orders');        const latestFailed = (ordersRes.data?.orders || []).find(
          (o) => o.orderStatus === 'Payment Failed' || o.paymentStatus === 'Failed'
        );
        targetOrderId = latestFailed?._id;
      }

      if (!targetOrderId) {
        toast.error('No pending failed order found');
        navigate('/orders');
        return;
      }

      const res = await api.get(`/payments/retry-check/${targetOrderId}`);
           if (res.data.success) {
        if (!res.data.allInStock) {
          toast.error('Some items are out of stock. Please review and select available items.');
        }
        setRetryModalData(res.data);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to retry payment');
    } finally {
      setRetrying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="luxury-panel max-w-lg w-full p-8 sm:p-10 text-center space-y-6 relative overflow-hidden border-red-500/40">
          <div className="mx-auto w-24 h-24 rounded-full bg-red-950/60 border-2 border-red-500/60 flex items-center justify-center shadow-lg">
            <XCircle size={46} className="text-red-400" />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] uppercase tracking-[0.3em] text-red-400 font-semibold block">
              TRANSACTION FAILED
            </span>
            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-white tracking-wide">
              Payment Unsuccessful
            </h1>
            <p className="text-xs text-[#D0C5AF]/80 leading-relaxed max-w-sm mx-auto">
              {errorReason}
            </p>
          </div>

          {amount > 0 && (
            <div className="bg-[#121212] border border-[#30463B]/60 rounded-sm p-4 flex justify-between items-center text-xs">
              <span className="text-[#D0C5AF]/60">Attempted Amount</span>
              <span className="text-[#FFE9B0] font-mono font-bold text-base">
                ₹{Number(amount).toLocaleString('en-IN')}
              </span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button
              type="button"
              disabled={retrying}
              onClick={handleRetryPayment}
              className="luxury-btn-gold flex-1 flex items-center justify-center gap-2 py-3 text-xs cursor-pointer"
            >
              {retrying ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
              <span>{retrying ? 'Loading...' : 'Retry Payment'}</span>
            </button>

            <Link
              to="/orders"
              className="luxury-btn-outline flex-1 flex items-center justify-center gap-2 py-3 text-xs"
            >
              <ArrowLeft size={15} />
              <span>View Orders</span>
            </Link>
          </div>

          <Link
            to="/shop"
            className="inline-flex items-center gap-1.5 text-xs text-[#D0C5AF]/70 hover:text-[#FFE9B0] uppercase tracking-wider pt-2"
          >
            <ShoppingBag size={13} />
            <span>Continue Shopping</span>
          </Link>
        </div>
          </main>

      <RetryPaymentModal retryData={retryModalData} onClose={() => setRetryModalData(null)} />
    </div>
  );
};

export default PaymentFailure;