import GeneralSettings from "../models/generalSettingsModel.js";

export const getOrCreateGeneralSettings = async () => {
  let settings = await GeneralSettings.findOne();
  if (!settings) {
    settings = await GeneralSettings.create({});
  }
  return settings;
};

// GET /api/settings/public (User-side Cart, Checkout, Contact Us, Page Title)
export const getPublicSettings = async (req, res, next) => {
  try {
    const s = await getOrCreateGeneralSettings();
    res.status(200).json({
      success: true,
      settings: {
        siteName: s.siteName || "NUVORA",
        deliveryCharge: s.deliveryCharge,
        freeShippingThreshold: s.freeShippingThreshold,
        supportEmail: s.supportEmail,
        contactPhone: s.contactPhone,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/settings
export const getAdminGeneralSettings = async (req, res, next) => {
  try {
    const s = await getOrCreateGeneralSettings();
    res.status(200).json({
      success: true,
      settings: {
        siteName: s.siteName || "NUVORA",
        deliveryCharge: s.deliveryCharge,
        freeShippingThreshold: s.freeShippingThreshold,
        supportEmail: s.supportEmail,
        contactPhone: s.contactPhone,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/settings
export const updateAdminGeneralSettings = async (req, res, next) => {
  try {
    const {
      siteName,
      deliveryCharge,
      freeShippingThreshold,
      supportEmail,
      contactPhone,
    } = req.body;

    if (
      deliveryCharge !== undefined &&
      (!Number.isFinite(Number(deliveryCharge)) || Number(deliveryCharge) < 0)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid delivery charge" });
    }
    if (
      freeShippingThreshold !== undefined &&
      (!Number.isFinite(Number(freeShippingThreshold)) ||
        Number(freeShippingThreshold) < 0)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid free shipping threshold" });
    }
    if (
      supportEmail !== undefined &&
      !/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,6}$/.test(
        String(supportEmail).trim(),
      )
    ) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Please enter a valid email address",
        });
    }
    if (contactPhone !== undefined) {
      const cleanedPhone = String(contactPhone).replace(/\D/g, "");
      if (
        !/^[6-9]\d{9}$/.test(cleanedPhone) ||
        /^(\d)\1{9}$/.test(cleanedPhone)
      ) {
        return res.status(400).json({
          success: false,
          message: "Please enter a valid 10-digit Indian mobile number",
        });
      }
    }

    const s = await getOrCreateGeneralSettings();
    if (siteName !== undefined && siteName.trim()) s.siteName = siteName.trim();
    if (deliveryCharge !== undefined)
      s.deliveryCharge = Math.max(0, Number(deliveryCharge) || 0);
    if (freeShippingThreshold !== undefined)
      s.freeShippingThreshold = Math.max(0, Number(freeShippingThreshold) || 0);
    if (supportEmail !== undefined)
      s.supportEmail = String(supportEmail).trim();
    if (contactPhone !== undefined)
      s.contactPhone = String(contactPhone).replace(/\D/g, "");

    await s.save();
    res.status(200).json({
      success: true,
      message: "General settings updated successfully",
      settings: s,
    });
  } catch (error) {
    next(error);
  }
};
