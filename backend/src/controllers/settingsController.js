import GeneralSettings from '../models/generalSettingsModel.js';
import User from '../models/userModel.js';
import { sendOtpEmail } from '../services/emailService.js';

export const getOrCreateGeneralSettings = async () => {
  let settings = await GeneralSettings.findOne();
  if (!settings) {
    settings = await GeneralSettings.create({
      ownerEmail: process.env.OWNER_EMAIL || process.env.EMAIL_USER || '',
    });
  }
  return settings;
};

// GET /api/settings/public (User-side Cart, Checkout, Contact Us)
export const getPublicSettings = async (req, res, next) => {
  try {
    const s = await getOrCreateGeneralSettings();
    res.status(200).json({
      success: true,
      settings: {
        deliveryCharge: s.deliveryCharge,
        freeShippingThreshold: s.freeShippingThreshold,
        supportEmail: s.supportEmail,
        contactPhone: s.contactPhone,
        contactAddress: s.contactAddress,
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
    const ownerEmail = process.env.OWNER_EMAIL || s.ownerEmail || process.env.EMAIL_USER || '';    res.status(200).json({
      success: true,
      settings: {
        deliveryCharge: s.deliveryCharge,
        freeShippingThreshold: s.freeShippingThreshold,
        supportEmail: s.supportEmail,
        contactPhone: s.contactPhone,
        contactAddress: s.contactAddress,
        ownerEmail,
        pendingAdminEmail: s.pendingAdminEmail || '',
      },
      adminEmail: req.user?.email || '',
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/admin/settings
export const updateAdminGeneralSettings = async (req, res, next) => {
  try {
    const {
      deliveryCharge,
      freeShippingThreshold,
      supportEmail,
      contactPhone,
      contactAddress,
    } = req.body;

    const s = await getOrCreateGeneralSettings();
    if (deliveryCharge !== undefined) s.deliveryCharge = Math.max(0, Number(deliveryCharge) || 0);
    if (freeShippingThreshold !== undefined)
      s.freeShippingThreshold = Math.max(0, Number(freeShippingThreshold) || 0);
    if (supportEmail !== undefined) s.supportEmail = supportEmail.trim();
    if (contactPhone !== undefined) s.contactPhone = contactPhone.trim();
    if (contactAddress !== undefined) s.contactAddress = contactAddress.trim();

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

// POST /api/admin/settings/request-email-change
export const requestAdminEmailChange = async (req, res, next) => {
  try {
    const { newEmail } = req.body;
    const cleaned = (newEmail || '').trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }
    if (cleaned === req.user.email?.toLowerCase()) {
      return res.status(400).json({ success: false, message: 'New email is same as current email' });
    }

    const existing = await User.findOne({ email: cleaned });
    if (existing) {
      return res.status(400).json({ success: false, message: 'This email is already in use' });
    }

    const s = await getOrCreateGeneralSettings();
    const ownerEmail = process.env.OWNER_EMAIL || s.ownerEmail || process.env.EMAIL_USER;    if (!ownerEmail) {
      return res.status(400).json({
        success: false,
        message: 'Owner email is not configured in .env (OWNER_EMAIL / EMAIL_USER)',
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    s.pendingAdminEmail = cleaned;
    s.emailChangeOtp = otp;
    s.emailChangeOtpExpiry = new Date(Date.now() + 5 * 60 * 1000);
    await s.save();

    await sendOtpEmail(
      ownerEmail,
      otp,
      `Owner Approval: Change Admin Email to ${cleaned}`
    );

    res.status(200).json({
      success: true,
      message: `Verification code sent to Owner email (${ownerEmail})`,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/admin/settings/verify-email-change
export const verifyAdminEmailChange = async (req, res, next) => {
  try {
    const { otp } = req.body;
    const s = await getOrCreateGeneralSettings();

    if (!s.pendingAdminEmail || !s.emailChangeOtp) {
      return res.status(400).json({ success: false, message: 'No pending email change request' });
    }
    if (!s.emailChangeOtpExpiry || new Date() > new Date(s.emailChangeOtpExpiry)) {
      return res.status(400).json({ success: false, message: 'Verification code expired. Please request again.' });
    }
    if (String(otp).trim() !== s.emailChangeOtp) {
      return res.status(400).json({ success: false, message: 'Invalid verification code' });
    }

    const adminUser = await User.findById(req.user._id);
    if (!adminUser) {
      return res.status(404).json({ success: false, message: 'Admin user not found' });
    }

    adminUser.email = s.pendingAdminEmail;
    await adminUser.save();

    const updatedEmail = s.pendingAdminEmail;
    s.pendingAdminEmail = '';
    s.emailChangeOtp = '';
    s.emailChangeOtpExpiry = null;
    await s.save();

    res.status(200).json({
      success: true,
      message: `Admin email updated to ${updatedEmail}`,
      adminEmail: updatedEmail,
    });
  } catch (error) {
    next(error);
  }
};