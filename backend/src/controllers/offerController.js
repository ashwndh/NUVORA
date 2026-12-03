import Offer from '../models/offerModel.js';

// POST /api/admin/offers
export const createOffer = async (req, res, next) => {
  try {
    const { title, offerType, product, category, discountPercentage, startDate, endDate } = req.body;

    if (!title || title.trim().length < 3) {
      return res.status(400).json({ success: false, message: 'Offer title must be at least 3 characters' });
    }
    if (!['product', 'category'].includes(offerType)) {
      return res.status(400).json({ success: false, message: 'Invalid offer type' });
    }
    if (offerType === 'product' && !product) {
      return res.status(400).json({ success: false, message: 'Please select a product' });
    }
    if (offerType === 'category' && !category) {
      return res.status(400).json({ success: false, message: 'Please select a category' });
    }

    const pct = Number(discountPercentage);
    if (isNaN(pct) || pct < 1 || pct > 90) {
      return res.status(400).json({ success: false, message: 'Discount percentage must be between 1% and 90%' });
    }

    const start = startDate ? new Date(startDate) : new Date();
    const end = new Date(endDate);
    if (!endDate || isNaN(end.getTime()) || end <= start) {
      return res.status(400).json({ success: false, message: 'End date must be after start date' });
    }
    end.setHours(23, 59, 59, 999);

    const offer = await Offer.create({
      title: title.trim(),
      offerType,
      product: offerType === 'product' ? product : null,
      category: offerType === 'category' ? category : null,
      discountPercentage: pct,
      startDate: start,
      endDate: end,
    });

    res.status(201).json({ success: true, message: 'Offer created successfully', offer });
  } catch (error) {
    next(error);
  }
};

// GET /api/admin/offers
export const getAllOffersAdmin = async (req, res, next) => {
  try {
    const offers = await Offer.find()
      .populate('product', 'name brand')
      .populate('category', 'name')
      .sort({ createdAt: -1 });
    res.json({ success: true, offers });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/admin/offers/:id/toggle
export const toggleOfferStatus = async (req, res, next) => {
  try {
    const offer = await Offer.findById(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    offer.isActive = !offer.isActive;
    await offer.save();
    res.json({
      success: true,
      message: `Offer ${offer.isActive ? 'activated' : 'deactivated'}`,
      offer,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/admin/offers/:id
export const deleteOffer = async (req, res, next) => {
  try {
    const offer = await Offer.findByIdAndDelete(req.params.id);
    if (!offer) return res.status(404).json({ success: false, message: 'Offer not found' });
    res.json({ success: true, message: 'Offer deleted successfully' });
  } catch (error) {
    next(error);
  }
};