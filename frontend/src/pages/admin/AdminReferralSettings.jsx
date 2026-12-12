import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, ArrowLeft, Save } from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const AdminReferralSettings = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    referrerReward: 500,
    referredUserReward: 500,
    maxRewardsPerUser: 10,
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get("/admin/referral-settings");
        if (res.data?.success && res.data.settings) {
          setForm({
            referrerReward: res.data.settings.referrerReward ?? 500,
            referredUserReward: res.data.settings.referredUserReward ?? 500,
            maxRewardsPerUser: res.data.settings.maxRewardsPerUser ?? 10,
          });
        }
      } catch (err) {
        toast.error(err.response?.data?.message || "Failed to load settings");
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const res = await api.put("/admin/referral-settings", form);
      if (res.data?.success) {
        toast.success("Referral settings saved");
        navigate("/admin/referrals");
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-heading tracking-[0.12em] text-[#F5F0E8]">
              Referral settings
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-1">
              Manage customer referrals, referral codes and rewards.
            </p>
          </div>

          <button
            onClick={() => navigate("/admin/referrals")}
            className="luxury-btn-gold flex items-center gap-2 text-xs font-semibold px-4 py-2.5 self-start sm:self-auto"
          >
            <ArrowLeft className="w-4 h-4" />
            REFERRAL ACTIVITY
          </button>
        </div>

        <form onSubmit={handleSubmit} className="luxury-panel p-6 space-y-6">
          <div className="flex items-center gap-2 pb-4 border-b border-[#30463B]">
            <Settings className="w-4 h-4 text-[#FFE9B0]" />
            <h2 className="text-sm font-heading tracking-[0.12em] text-[#FFE9B0] uppercase">
              Reward Configuration
            </h2>
          </div>

          {loading ? (
            <p className="text-xs text-[#9CA3AF] py-6">Loading settings...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Referrer Reward (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.referrerReward}
                  onChange={(e) =>
                    setForm({ ...form, referrerReward: e.target.value })
                  }
                  className="luxury-input-sm w-full"
                  required
                />
                <p className="text-[11px] text-[#9CA3AF] mt-1.5">
                  Wallet reward given to the customer who refers a new customer.
                </p>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Referred User Reward (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.referredUserReward}
                  onChange={(e) =>
                    setForm({ ...form, referredUserReward: e.target.value })
                  }
                  className="luxury-input-sm w-full"
                  required
                />
                <p className="text-[11px] text-[#9CA3AF] mt-1.5">
                  Wallet reward given to the new customer.
                </p>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Maximum Rewards Per User
                </label>
                <input
                  type="number"
                  min="1"
                  value={form.maxRewardsPerUser}
                  onChange={(e) =>
                    setForm({ ...form, maxRewardsPerUser: e.target.value })
                  }
                  className="luxury-input-sm w-full"
                  required
                />
                <p className="text-[11px] text-[#9CA3AF] mt-1.5">
                  Maximum number of successful referral rewards a customer can
                  receive.
                </p>
              </div>
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-[#30463B]/60">
            <button
              type="submit"
              disabled={saving || loading}
              className="luxury-btn-gold flex items-center gap-2 text-xs font-semibold px-6 py-2.5 disabled:opacity-50"
            >
              <Save className="w-4 h-4" />
              {saving ? "SAVING..." : "SAVE CHANGES"}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default AdminReferralSettings;
