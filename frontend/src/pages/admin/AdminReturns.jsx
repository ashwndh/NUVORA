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

const RETURN_FLOW = [
  'Return Requested',
  'Return Approved',
  'Return in Transit',
  'Returned',
  'Refund Processing',
  'Refunded',
];

const isReturnStatusDisabled = (currentStatus, targetStatus) => {
  if (currentStatus === 'Return Rejected') return targetStatus !== 'Return Rejected';
  if (currentStatus !== 'Return Requested' && targetStatus === 'Return Rejected') return true;
  if (RETURN_FLOW.includes(currentStatus) && RETURN_FLOW.includes(targetStatus)) {
    return RETURN_FLOW.indexOf(targetStatus) !== RETURN_FLOW.indexOf(currentStatus) + 1;
  }
  return false;
};

const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Return Requested':
      return 'bg-orange-950/60 text-orange-300 border-orange-500/40';
    case 'Return Approved':
      return 'bg-yellow-950/60 text-yellow-300 border-yellow-500/40';
    case 'Return Rejected':
      return 'bg-red-950/80 text-red-400 border-red-600/60';
    case 'Return in Transit':
      return 'bg-yellow-950/60 text-yellow-300 border-yellow-500/40';
    case 'Returned':
      return 'bg-lime-950/60 text-lime-300 border-lime-500/40';
    case 'Refund Processing':
      return 'bg-teal-950/60 text-teal-300 border-teal-500/40';
    case 'Refunded':
      return 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40';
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
  const [updatingId, setUpdatingId] = useState(null);
  const [rejectModal, setRejectModal] = useState({ open: false, id: null, reason: '' });

  const updateStatusApi = async (returnId, newStatus, adminNote = '') => {
    setUpdatingId(returnId);
    try {
      const res = await api.patch(`/admin/orders/${returnId}/status`, {
        status: newStatus,
        adminNote: adminNote.trim(),
      });
      if (res.data.success) {
        toast.success(`Return status updated to ${newStatus}`);
        setReturns((prev) =>
          prev.map((r) => (r._id === returnId ? { ...r, orderStatus: newStatus } : r))
        );
        setRejectModal({ open: false, id: null, reason: '' });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleQuickStatusChange = (returnId, newStatus) => {
    if (newStatus === 'Return Rejected') {
      setRejectModal({ open: true, id: returnId, reason: '' });
      return;
    }
    updateStatusApi(returnId, newStatus);
  };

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
                        <select
                          value={ret.orderStatus}
                          disabled={updatingId === ret._id}
                          onChange={(e) => handleQuickStatusChange(ret._id, e.target.value)}
                          className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-sm border bg-[#141C18] cursor-pointer focus:outline-none w-[180px] ${getStatusBadgeStyle(                            ret.orderStatus
                          )}`}
                        >
                          {RETURN_STATUS_FILTERS.map((st) => {
                            const isDisabled = isReturnStatusDisabled(ret.orderStatus, st);
                            return (
                              <option
                                key={st}
                                value={st}
                                disabled={isDisabled}
                                title={
                                  isDisabled
                                    ? `Cannot revert from ${ret.orderStatus} to ${st}`
                                    : ''
                                }
                                className={
                                  isDisabled
                                    ? 'bg-[#161616] text-gray-600'
                                    : 'bg-[#161616] text-white'
                                }
                              >
                                {st} {isDisabled ? '(Locked)' : ''}
                              </option>
                            );
                          })}
                        </select>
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

      {/* Rejection Reason Modal */}
      {rejectModal.open && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md w-full space-y-4">
            <h3 className="luxury-modal-title">Reject Return Request</h3>
            <p className="text-xs text-[#D0C5AF]/75">
              Please provide a mandatory reason for rejecting this return (min 5 characters).
            </p>
            <textarea
              rows={3}
              value={rejectModal.reason}
              onChange={(e) => setRejectModal((prev) => ({ ...prev, reason: e.target.value }))}
              placeholder="Enter rejection reason..."
              className="luxury-input-sm w-full resize-none"
            />
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRejectModal({ open: false, id: null, reason: '' })}
                className="luxury-btn-outline cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={updatingId === rejectModal.id}
                onClick={() => {
                  if (!rejectModal.reason.trim() || rejectModal.reason.trim().length < 5) {
                    toast.error('Rejection reason must be at least 5 characters');
                    return;
                  }
                  updateStatusApi(rejectModal.id, 'Return Rejected', rejectModal.reason);
                }}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm bg-red-600/80 hover:bg-red-600 text-white border border-red-500/40 cursor-pointer"
              >
                {updatingId === rejectModal.id ? 'Saving...' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
export default AdminReturns;