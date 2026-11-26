import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  Search,
  X,
  ChevronRight,
  Download,
  Eye,
  Watch,
  Calendar,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { generateInvoicePDF } from '../utils/invoiceGenerator';

const getStatusBadgeClass = (status) => {
  switch (status) {
    case 'Pending':
      return 'bg-amber-950/60 text-amber-300 border-amber-500/40';
    case 'Shipped':
    case 'Out for Delivery':
      return 'bg-sky-950/60 text-sky-300 border-sky-500/40';
    case 'Delivered':
      return 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40';
    case 'Cancelled':
    case 'Return Rejected':
      return 'bg-red-950/60 text-red-300 border-red-500/40';
    default:
      return 'bg-[#FFE9B0]/15 text-[#FFE9B0] border-[#FFE9B0]/40';
  }
};

const Orders = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [activeSearch, setActiveSearch] = useState('');

  useEffect(() => {
    if (!user) {
      navigate('/login', { state: { from: '/orders' } });
      return;
    }

    const fetchOrders = async () => {
      setLoading(true);
      try {
        const res = await api.get('/orders/my-orders', {
          params: activeSearch ? { search: activeSearch } : {},
        });
        if (res.data.success) {
          setOrders(res.data.orders || []);
        }
      } catch {
        toast.error('Failed to load your orders');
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

  const handleClearSearch = () => {
    setSearchInput('');
    setActiveSearch('');
  };

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumbs */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-4 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex items-center gap-2 text-xs text-[#D0C5AF]/70 uppercase tracking-wider">
          <Link to="/" className="hover:text-[#FFE9B0] transition-colors">Home</Link>
          <ChevronRight size={12} className="text-gray-500" />
          <Link to="/profile" className="hover:text-[#FFE9B0] transition-colors">My Account</Link>
          <ChevronRight size={12} className="text-gray-500" />
          <span className="text-[#FFE9B0] font-medium">My Orders</span>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full">
        {/* Header + Search */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-6 border-b border-[#30463B]/50">
          <div>
            <span className="text-[11px] uppercase tracking-[0.25em] text-[#D4AF37] font-semibold block mb-1">
              ACQUISITION ARCHIVE
            </span>
            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
              My Orders
            </h1>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 w-full md:w-96">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by Order ID or timepiece..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="luxury-input-sm !pl-9 !pr-8 w-full"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                >
                  <X size={14} />
                </button>
              )}
            </div>
            <button type="submit" className="luxury-btn-gold !py-2 !px-4 text-xs cursor-pointer">
              Search
            </button>
          </form>
        </div>

        {/* Orders List */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((n) => (
              <div key={n} className="luxury-panel h-36 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="luxury-panel py-16 px-6 text-center max-w-lg mx-auto my-8">
            <Package size={44} className="mx-auto text-[#FFE9B0]/40 mb-4" />
            <h3 className="text-lg font-heading font-medium text-white mb-2">
              {activeSearch ? 'No Matching Orders Found' : 'No Orders Yet'}
            </h3>
            <p className="text-xs text-[#D0C5AF]/70 mb-6">
              {activeSearch
                ? `We could not find any orders matching "${activeSearch}".`
                : 'Your private horological collection awaits. Explore our vault to place your first order.'}
            </p>
            {activeSearch ? (
              <button onClick={handleClearSearch} className="luxury-btn-outline text-xs cursor-pointer">
                Clear Search
              </button>
            ) : (
              <Link to="/shop" className="luxury-btn-gold inline-flex items-center gap-2 text-xs">
                <Watch size={15} />
                <span>Explore Collections</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order._id}
                className="luxury-panel p-5 hover:border-[#FFE9B0]/40 transition-all space-y-4"
              >
                {/* Top Row: Order ID, Date, Status, Total */}
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#30463B]/40">
                  <div className="flex flex-wrap items-center gap-6">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block">
                        Order ID
                      </span>
                      <span className="text-sm font-mono font-bold text-[#FFE9B0]">
                        {order.orderId}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block">
                        Order Date
                      </span>
                      <span className="text-xs text-white flex items-center gap-1.5 mt-0.5">
                        <Calendar size={12} className="text-[#D4AF37]" />
                        {new Date(order.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-[#D0C5AF]/60 block">
                        Total Amount
                      </span>
                      <span className="text-sm font-bold text-white">
                        ₹{order.totalAmount?.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] uppercase tracking-wider font-bold px-3 py-1 rounded-full border ${getStatusBadgeClass(
                      order.orderStatus
                    )}`}
                  >
                    {order.orderStatus}
                  </span>
                </div>

                {/* Bottom Row: Items preview + Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3 overflow-x-auto">
                    {order.items?.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2.5 bg-[#121212] p-2 rounded-sm border border-[#30463B]/40 shrink-0">
                        <div className="w-11 h-11 rounded-sm bg-black overflow-hidden">
                          {item.image ? (
                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                          ) : (
                            <Watch size={16} className="m-auto mt-3 text-gray-600" />
                          )}
                        </div>
                        <div className="max-w-[160px]">
                          <p className="text-xs font-medium text-white truncate">{item.name}</p>
                          <p className="text-[10px] text-[#D0C5AF]/70">
                            Qty: {item.quantity} {item.color ? `• ${item.color}` : ''}
                          </p>
                        </div>
                      </div>
                    ))}
                    {order.items?.length > 3 && (
                      <span className="text-xs text-[#FFE9B0] font-medium pl-1">
                        +{order.items.length - 3} more
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {order.orderStatus !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => generateInvoicePDF(order)}
                        className="luxury-btn-outline !py-2 !px-3 text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download size={13} /> Invoice
                      </button>
                    )}
                    <Link
                      to={`/orders/${order._id}`}
                      className="luxury-btn-gold !py-2 !px-4 text-xs flex items-center gap-1.5"
                    >
                      <Eye size={13} /> View Details
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Orders;