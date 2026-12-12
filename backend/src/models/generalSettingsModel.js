import mongoose from "mongoose";

const generalSettingsSchema = new mongoose.Schema(
  {
    siteName: { type: String, default: "NUVORA", trim: true },
    deliveryCharge: { type: Number, default: 150, min: 0 },
    freeShippingThreshold: { type: Number, default: 2999, min: 0 },
    supportEmail: { type: String, default: "concierge@nuvora.com", trim: true },
    contactPhone: { type: String, default: "+91 98765 43210", trim: true },
  },
  { timestamps: true },
);

const GeneralSettings = mongoose.model(
  "GeneralSettings",
  generalSettingsSchema,
);
export default GeneralSettings;
