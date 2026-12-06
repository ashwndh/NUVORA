import { useState, useEffect } from 'react';
import { Truck, Mail, Globe, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from './AdminLayout';
import api from '../../api/axios';

const AdminSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    siteName: 'NUVORA',
    deliveryCharge: 150,
    freeShippingThreshold: 2999,
    supportEmail: '',
    contactPhone: '',
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/settings');
        if (res.data?.success) {
          const s = res.data.settings || {};
          setForm({
            siteName: s.siteName || 'NUVORA',
            deliveryCharge: s.deliveryCharge ?? 150,
            freeShippingThreshold: s.freeShippingThreshold ?? 2999,
            supportEmail: s.supportEmail || '',
            contactPhone: s.contactPhone || '',
          });
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.put('/admin/settings', form);
      if (res.data?.success) {
        if (form.siteName?.trim()) {
          document.title = form.siteName.trim();
        }
        toast.success('General settings updated');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-heading tracking-[0.14em] text-[#FFE9B0] uppercase">
            General Settings
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Configure storefront name, delivery charges & contact us details
          </p>
        </div>

        <form onSubmit={handleSaveGeneral} className="luxury-panel p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[#30463B]">
            <Truck className="w-4 h-4 text-[#FFE9B0]" />
            <h2 className="text-sm font-heading tracking-[0.14em] text-[#FFE9B0] uppercase">
              Storefront, Delivery & Contact Details
            </h2>
          </div>

          {loading ? (
            <p className="text-xs text-[#9CA3AF]">Loading settings...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="md:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Page / Store Name
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={form.siteName}
                    onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                    className="luxury-input-sm w-full pl-9"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Delivery Charge (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.deliveryCharge}
                  onChange={(e) => setForm({ ...form, deliveryCharge: e.target.value })}
                  className="luxury-input-sm w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Free Shipping Above (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.freeShippingThreshold}
                  onChange={(e) => setForm({ ...form, freeShippingThreshold: e.target.value })}
                  className="luxury-input-sm w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Contact Us Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={form.supportEmail}
                    onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                    className="luxury-input-sm w-full pl-9"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  className="luxury-input-sm w-full"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end pt-3 border-t border-[#30463B]/60">
            <button
              type="submit"
              disabled={saving || loading}
              className="luxury-btn-gold flex items-center gap-2 text-xs font-semibold px-6 py-2.5 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? 'SAVING...' : 'SAVE SETTINGS'}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;