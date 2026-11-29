import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Eye, RotateCcw, X } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from './AdminLayout';
import api from '../../api/axios';

const RETURN_STATUS_FILTERS = [
  'Return Requested',
  'Return Approved',
  'Return Rejected',
  'Return in Transit',
  'Returned',
  'Refund Processing',
  'Refunded',
];

const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Return Requested':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
    case 'Return Approved':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
    case 'Return Rejected':
      return 'bg-red-500/15 text-red-300 border-red-500/40';
    case 'Return in Transit':
      return 'bg-blue-500/15 text-blue-300 border-blue-500/40';
    case 'Returned':
      return 'bg-teal-500/15 text-teal-300 border-teal-500/40';
    case 'Refund Processing':
      return 'bg-purple-500/15 text-purple-300 border-purple-500/40';
    case 'Refunded':
      return 'bg-green-500/20 text-green-300 border-green-500/40';
    default:
      return 'bg-white/10 text-gray-300 border-white/20';
  }
};

const AdminReturns = () => {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('returns_only');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalReturns, setTotalReturns] = useState(0);

  const fetchReturns = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/orders', {
        params: {
          page,
          limit: 10,
          search: search.trim(),
          status: statusFilter,
          sort: 'newest',
        },
      });
      if (res.data.success) {
        setReturns(res.data.orders || []);
        setTotalPages(res.data.totalPages || 1);
        setTotalReturns(res.data.totalOrders || 0);
      }
    } catch {
      toast.error('Failed to load return requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchReturns();
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search, statusFilter]);

  const handleClearFilters = () => {
    setSearch('');
    setStatusFilter('returns_only');
    setPage(1);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
              Returns
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Review customer return requests, inspect reasons, and manage refund statuses.
            </p>
          </div>
          <div className="text-xs text-[#D0C5AF]/70 uppercase tracking-wider">
            Total Requests: <span className="text-[#FFE9B0] font-bold">{totalReturns}</span>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="luxury-panel p-4 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/50" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by Order ID or Customer..."
              className="luxury-input-sm w-full pl-9"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="luxury-input-sm min-w-[180px]"
            >
              <option value="returns_only" className="bg-[#161616]">
                Status: All Returns
              </option>
              {RETURN_STATUS_FILTERS.map((st) => (
                <option key={st} value={st} className="bg-[#161616]">
                  {st}
                </option>
              ))}
            </select>

            {(search || statusFilter !== 'returns_only') && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="luxury-btn-outline !py-2 !px-3 text-[11px] flex items-center gap-1.5 cursor-pointer"
              >
                <X size={13} /> Clear Filters
              </button>
            )}
          </div>
        </div>

        {/* Returns Table */}
        <div className="luxury-panel overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/70">
              Loading return requests...
            </div>
          ) : returns.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <RotateCcw size={32} className="mx-auto text-[#FFE9B0]/30" />
              <p className="text-sm text-white font-medium">No Return Requests Found</p>
              <p className="text-xs text-[#D0C5AF]/60">
                Customer return requests will appear here once submitted.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#30463B]/60 text-[10px] uppercase tracking-wider text-[#D0C5AF]/70 bg-[#121C18]">
                    <th className="py-3.5 px-4">Order ID</th>
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Date</th>
                    <th className="py-3.5 px-4">Return Reason</th>
                    <th className="py-3.5 px-4">Amount</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30463B]/30 text-xs">
                  {returns.map((ret) => (
                    <tr key={ret._id} className="hover:bg-[#192620]/60 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#FFE9B0]">
                        #{ret.orderId}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-white font-medium">
                          {ret.user?.name || ret.shippingAddress?.fullName || 'Customer'}
                        </p>
                        <p className="text-[11px] text-[#D0C5AF]/60">{ret.user?.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-[#D0C5AF]/80 whitespace-nowrap">
                        {new Date(ret.updatedAt || ret.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <p className="text-white truncate" title={ret.returnReason}>
                          {ret.returnReason || 'No reason provided'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-white whitespace-nowrap">
                        ₹{ret.totalAmount?.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full border ${getStatusBadgeStyle(
                            ret.orderStatus
                          )}`}
                        >
                          {ret.orderStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <Link
                          to={`/admin/returns/${ret._id}`}
                          title="Inspect Return Details"
                          className="inline-flex items-center justify-center p-2 rounded-sm bg-[#1C2822] hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#0B1713] border border-[#30463B] transition-colors"
                        >
                          <Eye size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-[#30463B]/40 flex items-center justify-between text-xs text-[#D0C5AF]/70">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="luxury-btn-outline !py-1.5 !px-3 disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="luxury-btn-outline !py-1.5 !px-3 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReturns;