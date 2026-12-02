import Wishlist from '../models/wishlistModel.js';
import Product from '../models/productModel.js';

// 1. Get User Wishlist with Populated Product Details
export const getWishlistService = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: 'items.product',
    select: 'name brand regularPrice salePrice images stock variants isDeleted category',
    populate: {
      path: 'category',
      select: 'name isDeleted',
    },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  // Keep unlisted products so UI can show them as Unavailable; only remove null/hard-deleted refs
  wishlist.items = wishlist.items.filter((item) => Boolean(item.product));
  return wishlist;
};

// 2. Add Item to Wishlist
export const addToWishlistService = async (userId, productId, color = null, colorCode = null, image = null) => {
  const product = await Product.findById(productId);
  if (!product || product.isDeleted) {
    const error = new Error('Timepiece not found or unavailable');
    error.statusCode = 404;
    throw error;
  }

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  // Check if this exact product & color is already in wishlist
  const exists = wishlist.items.some(
    (item) => item.product.toString() === productId && (!color || item.color === color)
  );

  if (exists) {
    const error = new Error('This timepiece is already in your wishlist');
    error.statusCode = 400;
    throw error;
  }

  wishlist.items.push({
    product: productId,
    color: color || null,
    colorCode: colorCode || null,
    image: image || (product.images && product.images[0]) || null,
  });

  await wishlist.save();
  return await getWishlistService(userId);
};

// 3. Remove Item from Wishlist
export const removeFromWishlistService = async (userId, targetId) => {
  const wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    const error = new Error('Wishlist not found');
    error.statusCode = 404;
    throw error;
  }

  // Filter out by item._id or product._id
  wishlist.items = wishlist.items.filter(
    (item) => item._id.toString() !== targetId && item.product.toString() !== targetId
  );

  await wishlist.save();
  return await getWishlistService(userId);
};

// 4. Toggle Item in Wishlist (Add if not exists, remove if exists)
export const toggleWishlistService = async (userId, productId, color = null, colorCode = null, image = null) => {
  const product = await Product.findById(productId);
  if (!product || product.isDeleted) {
    const error = new Error('Timepiece not found or unavailable');
    error.statusCode = 404;
    throw error;
  }

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  const existingIndex = wishlist.items.findIndex(
    (item) => item.product.toString() === productId && (!color || item.color === color)
  );

  let action = '';
  if (existingIndex > -1) {
    // Remove if already in wishlist
    wishlist.items.splice(existingIndex, 1);
    action = 'removed';
  } else {
    // Add to wishlist
    wishlist.items.push({
      product: productId,
      color: color || null,
      colorCode: colorCode || null,
      image: image || (product.images && product.images[0]) || null,
    });
    action = 'added';
  }

  await wishlist.save();
  const updated = await getWishlistService(userId);
  return { wishlist: updated, action };
};