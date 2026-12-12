import {
  getWishlistService,
  addToWishlistService,
  removeFromWishlistService,
  toggleWishlistService,
} from "../services/wishlistService.js";

// Get user wishlist
export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await getWishlistService(req.user._id);
    res.status(200).json({ success: true, wishlist });
  } catch (error) {
    next(error);
  }
};

// Add to wishlist
export const addToWishlist = async (req, res, next) => {
  try {
    const { productId, color, colorCode, image } = req.body;
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: "Product ID is required" });
    }
    const wishlist = await addToWishlistService(
      req.user._id,
      productId,
      color,
      colorCode,
      image,
    );
    res
      .status(200)
      .json({
        success: true,
        message: "Timepiece saved to wishlist",
        wishlist,
      });
  } catch (error) {
    next(error);
  }
};

// Remove from wishlist
export const removeFromWishlist = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const wishlist = await removeFromWishlistService(req.user._id, itemId);
    res
      .status(200)
      .json({
        success: true,
        message: "Timepiece removed from wishlist",
        wishlist,
      });
  } catch (error) {
    next(error);
  }
};

// Toggle wishlist
export const toggleWishlist = async (req, res, next) => {
  try {
    const { productId, color, colorCode, image } = req.body;
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: "Product ID is required" });
    }
    const { wishlist, action } = await toggleWishlistService(
      req.user._id,
      productId,
      color,
      colorCode,
      image,
    );
    res.status(200).json({
      success: true,
      message:
        action === "added" ? "Saved to wishlist" : "Removed from wishlist",
      action,
      wishlist,
    });
  } catch (error) {
    next(error);
  }
};
