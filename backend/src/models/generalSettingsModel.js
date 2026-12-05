import mongoose from 'mongoose';

const generalSettingsSchema = new mongoose.Schema(
  {
    deliveryCharge: { type: Number, default: 150, min: 0 },
    freeShippingThreshold: { type: Number, default: 2999, min: 0 },
    supportEmail: { type: String, default: 'concierge@nuvora.com', trim: true },
    contactPhone: { type: String, default: '+91 98765 43210', trim: true },
    contactAddress: {
      type: String,
      default: 'NUVORA Flagship Boutique, MG Road, Bengaluru, Karnataka - 560001',
      trim: true,
    },
    ownerEmail: { type: String, default: '', trim: true },
    pendingAdminEmail: { type: String, default: '' },
    emailChangeOtp: { type: String, default: '' },
    emailChangeOtpExpiry: { type: Date, default: null },
  },
  { timestamps: true }
);

const GeneralSettings = mongoose.model('GeneralSettings', generalSettingsSchema);
export default GeneralSettings;