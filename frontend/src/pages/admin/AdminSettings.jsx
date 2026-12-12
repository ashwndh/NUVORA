import { useState, useEffect } from "react";
import { Truck, Mail, Save } from "lucide-react";
import toast from "react-hot-toast";
import AdminLayout from "./AdminLayout";
import api from "../../api/axios";

const AdminSettings = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    deliveryCharge: 150,
    freeShippingThreshold: 2999,
    supportEmail: "",
    contactPhone: "",
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const res = await api.get("/admin/settings");
        if (res.data?.success) {
          const s = res.data.settings || {};
          const normalizedPhone = String(s.contactPhone || "")
            .replace(/^\+91\s*/, "")
            .replace(/\D/g, "")
            .slice(0, 10);
          setForm({
            deliveryCharge: s.deliveryCharge ?? 150,
            freeShippingThreshold: s.freeShippingThreshold ?? 2999,
            supportEmail: s.supportEmail || "",
            contactPhone: normalizedPhone,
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

  const handleSaveGeneral = async (e) => {
    e.preventDefault();

    const trimmedEmail = String(form.supportEmail || "").trim();
    const cleanedPhone = String(form.contactPhone || "").replace(/\D/g, "");
    const deliveryVal = Number(form.deliveryCharge);
    const freeShipVal = Number(form.freeShippingThreshold);

    if (
      form.deliveryCharge === "" ||
      !Number.isFinite(deliveryVal) ||
      deliveryVal < 0
    ) {
      toast.error("Please enter a valid Delivery Charge (numbers only)");
      return;
    }

    if (
      form.freeShippingThreshold === "" ||
      !Number.isFinite(freeShipVal) ||
      freeShipVal < 0
    ) {
      toast.error(
        "Please enter a valid Free Shipping Above amount (numbers only)",
      );
      return;
    }

    if (
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,6}$/.test(
        trimmedEmail,
      )
    ) {
      toast.error("Please enter a valid Contact Us Email address");
      return;
    }

    if (
      !/^[6-9]\d{9}$/.test(cleanedPhone) ||
      /^(\d)\1{9}$/.test(cleanedPhone)
    ) {
      toast.error("Please enter a valid 10-digit Indian mobile number");
      return;
    }

    try {
      setSaving(true);
      const payload = {
        deliveryCharge: deliveryVal,
        freeShippingThreshold: freeShipVal,
        supportEmail: trimmedEmail,
        contactPhone: cleanedPhone,
      };
      const res = await api.put("/admin/settings", payload);
      if (res.data?.success) {
        toast.success("General settings updated");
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
        <div>
          <h1 className="text-xl sm:text-2xl font-heading tracking-[0.14em] text-[#FFE9B0] uppercase">
            General Settings
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Configure delivery charges & contact us details
          </p>
        </div>

        <form
          onSubmit={handleSaveGeneral}
          noValidate
          className="luxury-panel p-6 space-y-6"
        >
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
                  type="text"
                  inputMode="numeric"
                  value={form.deliveryCharge}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      deliveryCharge: e.target.value.replace(/\D/g, ""),
                    })
                  }
                  className="luxury-input-sm w-full"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Free Shipping Above (₹)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.freeShippingThreshold}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      freeShippingThreshold: e.target.value.replace(/\D/g, ""),
                    })
                  }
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
                    onChange={(e) =>
                      setForm({ ...form, supportEmail: e.target.value })
                    }
                    placeholder="e.g. concierge@nuvora.com"
                    className="luxury-input-sm w-full pl-9"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#D0C5AF] mb-2">
                  Contact Phone (10-Digit Indian Mobile)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.contactPhone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      contactPhone: e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10),
                    })
                  }
                  placeholder="e.g. 9876543210"
                  className="luxury-input-sm w-full"
                  required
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
              {saving ? "SAVING..." : "SAVE SETTINGS"}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
