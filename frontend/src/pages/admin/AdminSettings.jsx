import { useState, useEffect } from 'react';
import { Truck, Mail, MapPin, ShieldCheck, Save, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from './AdminLayout';
import api from '../../api/axios';

const AdminSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');

  const [form, setForm] = useState({
    deliveryCharge: 150,
    freeShippingThreshold: 2999,
    supportEmail: '',
    contactPhone: '',
    contactAddress: '',
  });

  // Admin Email Change with Owner Approval
  const [newEmail, setNewEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
    const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get('/admin/settings');
        if (res.data?.success) {
          const s = res.data.settings || {};
          setForm({
            deliveryCharge: s.deliveryCharge ?? 150,
            freeShippingThreshold: s.freeShippingThreshold ?? 2999,
            supportEmail: s.supportEmail || '',
            contactPhone: s.contactPhone || '',
            contactAddress: s.contactAddress || '',
          });
          setOwnerEmail(s.ownerEmail || '');
          setAdminEmail(res.data.adminEmail || '');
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
        toast.success('General settings updated');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleRequestEmailChange = async () => {
    if (!newEmail.trim()) {
      toast.error('Enter the new admin email');
      return;
    }
    try {
      setSendingOtp(true);
      const res = await api.post('/admin/settings/request-email-change', { newEmail });
           if (res.data?.success) {
        setOtpSent(true);
        setResendTimer(60);
        toast.success(res.data.message);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send owner verification code');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyEmailChange = async () => {
    if (!otp.trim()) {
      toast.error('Enter the verification code from Owner');
      return;
    }
    try {
      setVerifyingOtp(true);
      const res = await api.post('/admin/settings/verify-email-change', { otp });
      if (res.data?.success) {
        toast.success(res.data.message);
        setAdminEmail(res.data.adminEmail);
        setNewEmail('');
        setOtp('');
        setOtpSent(false);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid verification code');
    } finally {
      setVerifyingOtp(false);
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
            Configure delivery charges, storefront contact details & admin email security
          </p>
        </div>

        {/* Storefront & Delivery Settings */}
        <form onSubmit={handleSaveGeneral} className="luxury-panel p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[#30463B]">
            <Truck className="w-4 h-4 text-[#FFE9B0]" />
            <h2 className="text-sm font-heading tracking-[0.14em] text-[#FFE9B0] uppercase">
              Delivery & Contact Details
            </h2>
          </div>

          {loading ? (
            <p className="text-xs text-[#9CA3AF]">Loading settings...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                  Support Email (User Contact Us)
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

              <div className="md:col-span-2">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Store Contact Address (Displayed on Website)
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-3" />
                  <textarea
                    rows="2"
                    value={form.contactAddress}
                    onChange={(e) => setForm({ ...form, contactAddress: e.target.value })}
                    className="luxury-input-sm w-full pl-9"
                  />
                </div>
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

        {/* Admin Email Change (Owner Approval Required) */}
        <div className="luxury-panel p-6 space-y-5">
          <div className="flex items-center gap-2 pb-4 border-b border-[#30463B]">
            <ShieldCheck className="w-4 h-4 text-[#FFE9B0]" />
            <div>
              <h2 className="text-sm font-heading tracking-[0.14em] text-[#FFE9B0] uppercase">
                Admin Email Security (Owner Approval)
              </h2>
              <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                Changing the employee admin email requires a verification code sent to the Owner ({ownerEmail || 'Not configured'}).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                Current Admin Email
              </label>
              <input
                type="text"
                value={adminEmail}
                disabled
                className="luxury-input-sm w-full opacity-70 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                New Admin Email
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="newadmin@nuvora.com"
                  className="luxury-input-sm flex-1"
                />
                <button
                  type="button"
                  onClick={handleRequestEmailChange}
                  disabled={sendingOtp}
                  className="luxury-btn-outline flex items-center gap-1.5 text-xs px-4 py-2 shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  {sendingOtp ? 'Sending...' : 'Send Owner OTP'}
                </button>
              </div>
            </div>
          </div>

          {otpSent && (
            <div className="p-4 rounded-lg bg-[#0B1713] border border-[#D4AF37]/40 flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#FFE9B0] mb-2">
                  Enter Owner Verification Code
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="6-digit OTP from owner email"
                  className="luxury-input-sm w-full"
                />
              </div>
                          <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRequestEmailChange}
                  disabled={sendingOtp || resendTimer > 0}
                  className="luxury-btn-outline text-xs px-4 py-2.5 disabled:opacity-50"
                >
                  {sendingOtp
                    ? 'Sending...'
                    : resendTimer > 0
                    ? `Resend in ${resendTimer}s`
                    : 'Resend OTP'}
                </button>
                <button
                  type="button"
                  onClick={handleVerifyEmailChange}
                  disabled={verifyingOtp}
                  className="luxury-btn-gold text-xs font-semibold px-5 py-2.5"
                >
                  {verifyingOtp ? 'Verifying...' : 'VERIFY & UPDATE EMAIL'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;