import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { XCircle, RotateCcw, ShoppingBag, ArrowLeft, Loader2 } from 'lucide-react';
import { useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import api from '../api/axios';
import { fetchCart } from '../redux/slices/cartSlice';
import { useAuth } from '../context/AuthContext';

const PaymentFailure = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const [retrying, setRetrying] = useState(false);

  const {
    amount = 0,
    addressId = '',
    couponCode = '',
    cartItemIds = [],
    errorReason = 'Your online transaction could not be completed or was cancelled.',
  } = location.state || {};

  const handleRetryPayment = async () => {
    if (!amount || !addressId) {
      navigate('/checkout');
      return;
    }

    setRetrying(true);
    try {
      const { data } = await api.post('/payments/create-order', { amount });
      if (!data.success) throw new Error('Could not initialize payment');

      const options = {
        key: data.key,
        amount: data.order.amount,
        currency: data.order.currency,
        name: 'NUVORA',
        description: 'Haute Horlogerie Acquisition',
        order_id: data.order.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#FFE9B0' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              ...response,
              addressId,
              couponCode,
              cartItemIds,
            });
            if (verifyRes.data.success) {
              sessionStorage.removeItem('checkoutItemIds');
              await dispatch(fetchCart());
              toast.success('Payment successful!');
              navigate(`/order-success/${verifyRes.data.order._id}`, {
                state: { order: verifyRes.data.order },
                replace: true,
              });
            }
          } catch (err) {
            toast.error(err.response?.data?.message || 'Payment verification failed');
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        toast.error(resp.error?.description || 'Payment failed again. Please try another method.');
      });
      rzp.open();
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
            {amount > 0 && addressId ? (
              <button
                type="button"
                disabled={retrying}
                onClick={handleRetryPayment}
                className="luxury-btn-gold flex-1 flex items-center justify-center gap-2 py-3 text-xs cursor-pointer"
              >
                {retrying ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
                <span>{retrying ? 'Opening Razorpay...' : 'Retry Payment'}</span>
              </button>
            ) : (
              <Link
                to="/checkout"
                className="luxury-btn-gold flex-1 flex items-center justify-center gap-2 py-3 text-xs"
              >
                <RotateCcw size={15} />
                <span>Return to Checkout</span>
              </Link>
            )}

            <Link
              to="/cart"
              className="luxury-btn-outline flex-1 flex items-center justify-center gap-2 py-3 text-xs"
            >
              <ArrowLeft size={15} />
              <span>Back to Cart</span>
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
    </div>
  );
};

export default PaymentFailure;