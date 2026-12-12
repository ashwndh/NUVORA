import {
  getCartService,
  addToCartService,
  updateCartQuantityService,
  removeFromCartService,
  clearCartService,
} from "../services/cartService.js";

export const getCart = async (req, res) => {
  try {
    const cart = await getCartService(req.user._id);
    res.status(200).json({ success: true, cart });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch cart",
    });
  }
};

export const addToCart = async (req, res) => {
  try {
    const { productId, quantity, color, colorCode, image } = req.body;
    if (!productId) {
      return res
        .status(400)
        .json({ success: false, message: "Product ID is required" });
    }
    const cart = await addToCartService(
      req.user._id,
      productId,
      quantity,
      color,
      colorCode,
      image,
    );
    res
      .status(200)
      .json({ success: true, message: "Timepiece added to bag", cart });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to add to bag",
    });
  }
};

export const updateQuantity = async (req, res) => {
  try {
    const { productId, quantity, color } = req.body;
    const cart = await updateCartQuantityService(
      req.user._id,
      productId,
      quantity,
      color,
    );
    res.status(200).json({ success: true, message: "Cart updated", cart });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update quantity",
    });
  }
};

export const removeFromCart = async (req, res) => {
  try {
    const { productId } = req.params;
    const cart = await removeFromCartService(req.user._id, productId);
    res
      .status(200)
      .json({ success: true, message: "Item removed from bag", cart });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to remove item",
    });
  }
};

export const clearCart = async (req, res) => {
  try {
    const cart = await clearCartService(req.user._id);
    res.status(200).json({ success: true, message: "Cart cleared", cart });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to clear cart",
    });
  }
};
