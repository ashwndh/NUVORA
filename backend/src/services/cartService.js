import Cart from "../models/cartModel.js";
import Product from "../models/productModel.js";
import { getActiveOffersMap, getBestSalePrice } from "../utils/offerHelper.js";
import { getSignedS3Url } from "../utils/s3Helper.js";
/**
 * 1. Get User's Cart with latest product details & stock validation
 */
export const getCartService = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate({
    path: "items.product",
    select:
      "name brand regularPrice salePrice stock images variants isDeleted category",
    populate: {
      path: "category",
      select: "name isDeleted",
    },
  });

  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
    return {
      items: [],
      subtotal: 0,
      totalItems: 0,
      hasOutOfStock: false,
      hasUnlisted: false,
    };
  }

  let hasOutOfStock = false;
  let hasUnlisted = false;
  let subtotal = 0;
  let totalItems = 0;
  const offerMaps = await getActiveOffersMap();

  const validItems = await Promise.all(
    cart.items.map(async (item) => {
      const prod = item.product;

      const isProductUnlisted =
        !prod || prod.isDeleted || (prod.category && prod.category.isDeleted);

      // Check variant stock if color is specified
      const variant = prod?.variants?.find((v) => v.color === item.color);
      const effectiveStock = variant ? variant.stock : prod ? prod.stock : 0;
      const variantImage =
        item.image || variant?.images?.[0] || prod?.images?.[0];

      const isOutOfStock =
        !isProductUnlisted &&
        (effectiveStock === 0 || effectiveStock < item.quantity);

      if (isProductUnlisted) hasUnlisted = true;
      if (isOutOfStock) hasOutOfStock = true;

      const activeRegPrice =
        variant?.regularPrice > 0 ? variant.regularPrice : prod?.regularPrice;
      const rawSalePrice =
        variant?.regularPrice > 0 ? variant.salePrice : prod?.salePrice;
      const { salePrice: activeSalePrice } = prod
        ? getBestSalePrice(
            activeRegPrice,
            rawSalePrice,
            prod._id,
            prod.category,
            offerMaps,
          )
        : { salePrice: rawSalePrice };

      const currentPrice =
        prod && activeSalePrice && activeSalePrice < activeRegPrice
          ? activeSalePrice
          : prod
            ? activeRegPrice
            : item.price;

      if (!isProductUnlisted) {
        subtotal += currentPrice * item.quantity;
        totalItems += item.quantity;
      }

      return {
        _id: item._id,
        product: prod,
        color: item.color,
        colorCode: item.colorCode || variant?.colorCode,
        image: variantImage ? await getSignedS3Url(variantImage) : variantImage,
        quantity: item.quantity,
        price: currentPrice,
        isProductUnlisted,
        isOutOfStock,
        availableStock: effectiveStock,
      };
    }),
  );

  return {
    _id: cart._id,
    items: validItems,
    subtotal,
    totalItems,
    hasOutOfStock,
    hasUnlisted,
  };
};

/**
 * 2. Add Product to Cart with stock & max unit validation
 */
export const addToCartService = async (
  userId,
  productId,
  quantity = 1,
  color = null,
  colorCode = null,
  image = null,
) => {
  const reqQty = Math.max(1, parseInt(quantity, 10) || 1);

  const product = await Product.findById(productId).populate(
    "category",
    "isDeleted",
  );
  if (
    !product ||
    product.isDeleted ||
    (product.category && product.category.isDeleted)
  ) {
    const error = new Error(
      "This timepiece is unlisted or no longer available.",
    );
    error.statusCode = 400;
    throw error;
  }

  // Find variant if color provided
  let variant = null;
  if (color && product.variants?.length > 0) {
    variant = product.variants.find(
      (v) => v.color.toLowerCase() === color.toLowerCase(),
    );
  }

  const availableStock = variant ? variant.stock : product.stock;

  if (availableStock === 0) {
    const error = new Error(
      `${color ? color + " edition" : "This timepiece"} is currently out of stock.`,
    );
    error.statusCode = 400;
    throw error;
  }
  const offerMaps = await getActiveOffersMap();
  const activeRegPrice =
    variant?.regularPrice > 0 ? variant.regularPrice : product.regularPrice;
  const rawSalePrice =
    variant?.regularPrice > 0 ? variant.salePrice : product.salePrice;
  const { salePrice: activeSalePrice } = getBestSalePrice(
    activeRegPrice,
    rawSalePrice,
    product._id,
    product.category,
    offerMaps,
  );

  const effectivePrice =
    activeSalePrice && activeSalePrice < activeRegPrice
      ? activeSalePrice
      : activeRegPrice;

  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = new Cart({ user: userId, items: [] });
  }

  const currentTotalQty = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  if (currentTotalQty + reqQty > 10) {
    const error = new Error(
      "Cart limit exceeded: Maximum 10 items allowed per order.",
    );
    error.statusCode = 400;
    throw error;
  }

  // Match existing item by BOTH productId AND color
  const existingItemIndex = cart.items.findIndex(
    (item) =>
      item.product.toString() === productId &&
      (item.color || null) === (color || null),
  );

  const variantImage = image || variant?.images?.[0] || product.images?.[0];

  if (existingItemIndex > -1) {
    const newQuantity = cart.items[existingItemIndex].quantity + reqQty;

    if (newQuantity > 5) {
      const error = new Error(
        "Client limit exceeded: Maximum 5 units allowed per timepiece.",
      );
      error.statusCode = 400;
      throw error;
    }

    if (newQuantity > availableStock) {
      const error = new Error(
        `Only ${availableStock} units available for this edition.`,
      );
      error.statusCode = 400;
      throw error;
    }

    cart.items[existingItemIndex].quantity = newQuantity;
    cart.items[existingItemIndex].price = effectivePrice;
    if (variantImage) cart.items[existingItemIndex].image = variantImage;
  } else {
    if (reqQty > 5) {
      const error = new Error(
        "Client limit exceeded: Maximum 5 units allowed per timepiece.",
      );
      error.statusCode = 400;
      throw error;
    }

    if (reqQty > availableStock) {
      const error = new Error(
        `Only ${availableStock} units available for this edition.`,
      );
      error.statusCode = 400;
      throw error;
    }

    cart.items.push({
      product: productId,
      color: variant ? variant.color : color || null,
      colorCode: variant ? variant.colorCode : colorCode || null,
      image: variantImage,
      quantity: reqQty,
      price: effectivePrice,
    });
  }

  await cart.save();
  return getCartService(userId);
};

/*3. Update Cart Item Quantity*/
export const updateCartQuantityService = async (
  userId,
  productId,
  quantity,
  color = null,
) => {
  const newQty = parseInt(quantity, 10);
  if (isNaN(newQty) || newQty < 1) {
    const error = new Error("Quantity must be at least 1.");
    error.statusCode = 400;
    throw error;
  }

  if (newQty > 5) {
    const error = new Error("Client limit exceeded: Maximum 5 units allowed.");
    error.statusCode = 400;
    throw error;
  }

  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    const error = new Error("Cart not found.");
    error.statusCode = 404;
    throw error;
  }

  // Find item by cart item _id OR by (product id + color)
  const item = cart.items.find(
    (i) =>
      i._id.toString() === productId ||
      (i.product.toString() === productId && (!color || i.color === color)),
  );
  if (!item) {
    const error = new Error("Item not found in cart.");
    error.statusCode = 404;
    throw error;
  }

  const otherItemsQty = cart.items
    .filter((i) => i._id.toString() !== item._id.toString())
    .reduce((sum, i) => sum + i.quantity, 0);
  if (otherItemsQty + newQty > 10) {
    const error = new Error(
      "Cart limit exceeded: Maximum 10 items allowed per order.",
    );
    error.statusCode = 400;
    throw error;
  }

  // Look up product using item.product
  const product = await Product.findById(item.product);
  if (!product || product.isDeleted) {
    const error = new Error("Timepiece unavailable.");
    error.statusCode = 400;
    throw error;
  }

  // Check stock for this specific variant
  let availableStock = product.stock;
  if (item.color && product.variants?.length > 0) {
    const variant = product.variants.find(
      (v) => v.color.toLowerCase() === item.color.toLowerCase(),
    );
    if (variant) availableStock = variant.stock;
  }

  if (newQty > availableStock) {
    const error = new Error(
      `Only ${availableStock} units available for this edition.`,
    );
    error.statusCode = 400;
    throw error;
  }

  item.quantity = newQty;
  await cart.save();
  return getCartService(userId);
};

/**
 * 4. Remove Item from Cart (Supports removing by cart item _id or product id)
 */
export const removeFromCartService = async (userId, targetId) => {
  const cart = await Cart.findOne({ user: userId });
  if (!cart) {
    const error = new Error("Cart not found.");
    error.statusCode = 404;
    throw error;
  }

  // Remove by specific cart item ID (_id) OR by product ID
  cart.items = cart.items.filter(
    (item) =>
      item._id.toString() !== targetId && item.product.toString() !== targetId,
  );
  await cart.save();
  return getCartService(userId);
};

/**
 * 5. Clear Entire Cart
 */
export const clearCartService = async (userId) => {
  const cart = await Cart.findOne({ user: userId });
  if (cart) {
    cart.items = [];
    await cart.save();
  }
  return { items: [], subtotal: 0, totalItems: 0 };
};
