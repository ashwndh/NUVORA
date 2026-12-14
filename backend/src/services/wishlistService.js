import Wishlist from "../models/wishlistModel.js";
import Product from "../models/productModel.js";
import { getSignedS3Url, signProductImages } from "../utils/s3Helper.js";

// 1. Get User Wishlist with Populated Product Details
export const getWishlistService = async (userId) => {
  let wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: "items.product",
    select:
      "name brand regularPrice salePrice images stock variants isDeleted category",
    populate: {
      path: "category",
      select: "name isDeleted",
    },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  // Keep unlisted products as Unavailable; remove deleted products.
  const validItems = wishlist.items.filter((item) => Boolean(item.product));
  const wishlistObj = wishlist.toObject();
  wishlistObj.items = await Promise.all(
    validItems.map(async (item) => {
      const obj = item.toObject();
      obj.product = await signProductImages(obj.product);
      if (obj.image) obj.image = await getSignedS3Url(obj.image);
      return obj;
    }),
  );
  return wishlistObj;
};
// 2. Add Item to Wishlist
export const addToWishlistService = async (
  userId,
  productId,
  color = null,
  colorCode = null,
  image = null,
) => {
  const product = await Product.findById(productId);
  if (!product || product.isDeleted) {
    const error = new Error("Timepiece not found or unavailable");
    error.statusCode = 404;
    throw error;
  }

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  // Check if this exact product & color is already in wishlist
  const exists = wishlist.items.some(
    (item) =>
      item.product.toString() === productId && (!color || item.color === color),
  );

  if (exists) {
    const error = new Error("This timepiece is already in your wishlist");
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
    const error = new Error("Wishlist not found");
    error.statusCode = 404;
    throw error;
  }

  // Filter out by item._id or product._id
  wishlist.items = wishlist.items.filter(
    (item) =>
      item._id.toString() !== targetId && item.product.toString() !== targetId,
  );

  await wishlist.save();
  return await getWishlistService(userId);
};

// 4. Toggle Item in Wishlist (Add if not exists, remove if exists)
export const toggleWishlistService = async (
  userId,
  productId,
  color = null,
  colorCode = null,
  image = null,
) => {
  const product = await Product.findById(productId);
  if (!product || product.isDeleted) {
    const error = new Error("Timepiece not found or unavailable");
    error.statusCode = 404;
    throw error;
  }

  let wishlist = await Wishlist.findOne({ user: userId });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: userId, items: [] });
  }

  const existingIndex = wishlist.items.findIndex(
    (item) =>
      item.product.toString() === productId && (!color || item.color === color),
  );

  let action = "";
  if (existingIndex > -1) {
    // Remove if already in wishlist
    await Wishlist.findOneAndUpdate(
      { user: userId },
      {
        $pull: {
          items: color
            ? { product: productId, color }
            : { product: productId },
        },
      },
    );
    action = "removed";
  } else {
    // Add to wishlist
    await Wishlist.findOneAndUpdate(
      { user: userId },
      {
        $push: {
          items: {
            product: productId,
            color: color || null,
            colorCode: colorCode || null,
            image: image || (product.images && product.images[0]) || null,
          },
        },
      },
      { upsert: true },
    );
    action = "added";
  }
  
  const updated = await getWishlistService(userId);
  return { wishlist: updated, action };
};
