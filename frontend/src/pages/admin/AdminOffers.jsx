import { useState, useEffect } from 'react';
import { Tag, Plus, Trash2, X, ToggleLeft, ToggleRight } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from './AdminLayout';
import api from '../../api/axios';

const INITIAL_FORM = {
  title: '',
  offerType: 'product',
  product: '',
  category: '',
  discountPercentage: '',
  startDate: new Date().toISOString().split('T')[0],
  endDate: '',
};

const AdminOffers = () => {
  const [offers, setOffers] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [offersRes, prodRes, catRes] = await Promise.all([
        api.get('/admin/offers'),
        api.get('/admin/products', { params: { limit: 100 } }),
        api.get('/admin/categories'),
      ]);
      if (offersRes.data.success) setOffers(offersRes.data.offers || []);
      if (prodRes.data.success) setProducts(prodRes.data.products || []);
      if (catRes.data.success) setCategories(catRes.data.categories || []);
    } catch {
      toast.error('Failed to load offers');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || form.title.trim().length < 3) {
      return toast.error('Title must be at least 3 characters');
    }
    const pct = Number(form.discountPercentage);
    if (isNaN(pct) || pct < 1 || pct > 90) {
      return toast.error('Discount must be between 1% and 90%');
    }
    if (!form.endDate || new Date(form.endDate) <= new Date(form.startDate)) {
      return toast.error('End date must be after start date');
    }

    setSubmitting(true);
    try {
      const res = await api.post('/admin/offers', {
        ...form,
        discountPercentage: pct,
      });
      if (res.data.success) {
        toast.success(res.data.message);
        setShowModal(false);
        setForm(INITIAL_FORM);
        fetchAll();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create offer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await api.patch(`/admin/offers/${id}/toggle`);
      if (res.data.success) {
        toast.success(res.data.message);
        setOffers((prev) => prev.map((o) => (o._id === id ? { ...o, isActive: res.data.offer.isActive } : o)));
      }
    } catch {
      toast.error('Failed to update offer');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await api.delete(`/admin/offers/${deleteTarget._id}`);
      if (res.data.success) {
        toast.success('Offer deleted');
        setOffers((prev) => prev.filter((o) => o._id !== deleteTarget._id));
        setDeleteTarget(null);
      }
    } catch {
      toast.error('Failed to delete offer');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#D0C5AF]/60 mb-1">
              Promotions
            </p>
            <h1 className="text-2xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wider">
              Offer Management
            </h1>
            <p className="text-xs text-[#D0C5AF]/60 mt-1">
              When both Product and Category offers apply, the largest discount is automatically used.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setForm(INITIAL_FORM);
              setShowModal(true);
            }}
            className="luxury-btn-gold !py-2.5 !px-5 text-xs inline-flex items-center gap-2 self-start sm:self-auto cursor-pointer"
          >
            <Plus size={15} /> Create Offer
          </button>
        </div>

        <div className="luxury-panel !p-0 overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/70">Loading offers...</div>
          ) : offers.length === 0 ? (
            <div className="p-12 text-center text-xs text-[#D0C5AF]/60">No offers created yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#121C18] border-b border-[#30463B]/60 text-[10px] uppercase tracking-widest text-[#D0C5AF]/70">
                    <th className="py-3.5 px-4">Offer Title</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Target</th>
                    <th className="py-3.5 px-4">Discount</th>
                    <th className="py-3.5 px-4">Valid Until</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30463B]/40 text-xs">
                  {offers.map((o) => {
                    const isExpired = new Date(o.endDate) < new Date();
                    return (
                      <tr key={o._id} className="hover:bg-[#172620]/40 transition-colors">
                        <td className="py-3.5 px-4 font-medium text-white">{o.title}</td>
                        <td className="py-3.5 px-4 uppercase text-[10px] tracking-wider text-[#D4AF37]">
                          {o.offerType}
                        </td>
                        <td className="py-3.5 px-4 text-[#D0C5AF]">
                          {o.offerType === 'product'
                            ? o.product?.name || 'Deleted Product'
                            : o.category?.name || 'Deleted Category'}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-[#FFE9B0]">
                          {o.discountPercentage}% OFF
                        </td>
                        <td className="py-3.5 px-4 text-[#D0C5AF]/80">
                          {new Date(o.endDate).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-sm border ${
                              isExpired
                                ? 'bg-gray-900 text-gray-400 border-gray-700'
                                : o.isActive
                                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-500/40'
                                : 'bg-red-950/60 text-red-300 border-red-500/40'
                            }`}
                          >
                            {isExpired ? 'Expired' : o.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => handleToggle(o._id)}
                            className="text-[#FFE9B0] hover:opacity-80 cursor-pointer align-middle"
                          >
                            {o.isActive ? <ToggleRight size={18} /> : <ToggleLeft size={18} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(o)}
                            className="text-red-400 hover:text-red-300 cursor-pointer align-middle"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md w-full space-y-4">
            <div className="flex items-center justify-between border-b border-[#30463B]/50 pb-3">
              <h3 className="luxury-modal-title !mb-0 flex items-center gap-2">
                <Tag size={16} /> Create Offer
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-[#D0C5AF]/60 hover:text-white cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="luxury-label-sm">Offer Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Festive Horology Sale"
                  className="luxury-input-sm w-full"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="luxury-label-sm">Offer Type *</label>
                  <select
                    value={form.offerType}
                    onChange={(e) => setForm({ ...form, offerType: e.target.value, product: '', category: '' })}
                    className="luxury-input-sm w-full"
                  >
                    <option value="product" className="bg-[#0B1713]">Product Offer</option>
                    <option value="category" className="bg-[#0B1713]">Category Offer</option>
                  </select>
                </div>
                <div>
                  <label className="luxury-label-sm">Discount (%) *</label>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={form.discountPercentage}
                    onChange={(e) => setForm({ ...form, discountPercentage: e.target.value })}
                    placeholder="e.g. 20"
                    className="luxury-input-sm w-full"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="luxury-label-sm">
                  {form.offerType === 'product' ? 'Select Product *' : 'Select Category *'}
                </label>
                {form.offerType === 'product' ? (
                  <select
                    value={form.product}
                    onChange={(e) => setForm({ ...form, product: e.target.value })}
                    className="luxury-input-sm w-full"
                    required
                  >
                    <option value="" className="bg-[#0B1713]">-- Choose Product --</option>
                    {products.map((p) => (
                      <option key={p._id} value={p._id} className="bg-[#0B1713]">
                        {p.name} ({p.brand})
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="luxury-input-sm w-full"
                    required
                  >
                    <option value="" className="bg-[#0B1713]">-- Choose Category --</option>
                    {categories.map((c) => (
                      <option key={c._id} value={c._id} className="bg-[#0B1713]">
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="luxury-label-sm">Start Date *</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="luxury-input-sm w-full"
                    required
                  />
                </div>
                <div>
                  <label className="luxury-label-sm">End Date *</label>
                  <input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="luxury-input-sm w-full"
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-[#30463B]/40">
                <button type="button" onClick={() => setShowModal(false)} className="luxury-btn-outline">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="luxury-btn-gold cursor-pointer">
                  {submitting ? 'Creating...' : 'Create Offer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center space-y-4">
            <h3 className="luxury-modal-title">Delete Offer?</h3>
            <p className="text-xs text-[#D0C5AF]/80">
              Are you sure you want to delete <strong className="text-[#FFE9B0]">{deleteTarget.title}</strong>?
            </p>
            <div className="flex justify-center gap-3">
              <button type="button" onClick={() => setDeleteTarget(null)} className="luxury-btn-outline">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-sm text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminOffers;