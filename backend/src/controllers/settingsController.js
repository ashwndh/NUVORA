import GeneralSettings from '../models/generalSettingsModel.js';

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
        siteName: s.siteName || 'NUVORA',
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
        siteName: s.siteName || 'NUVORA',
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
    const { siteName, deliveryCharge, freeShippingThreshold, supportEmail, contactPhone } = req.body;

    const s = await getOrCreateGeneralSettings();
    if (siteName !== undefined && siteName.trim()) s.siteName = siteName.trim();
    if (deliveryCharge !== undefined) s.deliveryCharge = Math.max(0, Number(deliveryCharge) || 0);
    if (freeShippingThreshold !== undefined)
      s.freeShippingThreshold = Math.max(0, Number(freeShippingThreshold) || 0);
    if (supportEmail !== undefined) s.supportEmail = supportEmail.trim();
    if (contactPhone !== undefined) s.contactPhone = contactPhone.trim();

    await s.save();
    res.status(200).json({
      success: true,
      message: 'General settings updated successfully',
      settings: s,
    });
  } catch (error) {
    next(error);
  }
};