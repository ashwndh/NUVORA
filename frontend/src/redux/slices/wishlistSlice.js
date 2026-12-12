import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../api/axios";

//function that formats data received from the backend for frontend cards.
const formatItem = (item) => {
  const prod =
    item.product && typeof item.product === "object" ? item.product : {};
  const productId = prod._id || item.product || item._id;
  const color = item.color || item.selectedVariant?.color || null;
  const colorCode = item.colorCode || item.selectedVariant?.colorCode || null;

  return {
    _id: productId,
    wishlistItemId: item._id,
    wishlistKey: color ? `${productId}-${color}` : `${productId}-default`,
    name: prod.name || item.name || "",
    brand: prod.brand || item.brand || "",
    regularPrice: prod.regularPrice || item.regularPrice || 0,
    salePrice: prod.salePrice !== undefined ? prod.salePrice : item.salePrice,
    stock: prod.stock !== undefined ? prod.stock : item.stock,
    displayImage:
      item.image || item.displayImage || (prod.images && prod.images[0]) || "",
    images: prod.images || item.images || [],
    selectedVariant: color ? { color, colorCode } : null,
    color,
    colorCode,
    isUnlisted: Boolean(prod.isDeleted || prod.category?.isDeleted),
  };
};

// 1. Fetches the wishlist from the backend
export const fetchWishlist = createAsyncThunk(
  "wishlist/fetchWishlist",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/wishlist");
      const items = response.data.wishlist?.items || [];
      return items.map(formatItem);
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to fetch wishlist",
      );
    }
  },
  {
    condition: (_, { getState }) => !getState().wishlist.loading,
  },
);

// 2. Adds or removes a product from the wishlist (Toggle Wishlist - Used in ProductDetails.jsx)
export const toggleWishlist = createAsyncThunk(
  "wishlist/toggleWishlist",
  async (productData, { rejectWithValue }) => {
    try {
      const productId = productData._id;
      const color =
        productData.selectedVariant?.color || productData.color || null;
      const colorCode =
        productData.selectedVariant?.colorCode || productData.colorCode || null;
      const image =
        productData.displayImage ||
        (productData.images && productData.images[0]) ||
        null;

      const response = await api.post("/wishlist/toggle", {
        productId,
        color,
        colorCode,
        image,
      });
      const items = response.data.wishlist?.items || [];
      return items.map(formatItem);
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to update wishlist",
      );
    }
  },
);

// 3. Removes a product from the wishlist (Used in Wishlist.jsx & cartSlice.js)
export const removeFromWishlist = createAsyncThunk(
  "wishlist/removeFromWishlist",
  async (targetId, { rejectWithValue }) => {
    try {
      const response = await api.delete(`/wishlist/remove/${targetId}`);
      const items = response.data.wishlist?.items || [];
      return items.map(formatItem);
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to remove from wishlist",
      );
    }
  },
);

const wishlistSlice = createSlice({
  name: "wishlist",
  initialState: {
    items: [],
    loading: false,
    initialized: false,
    error: null,
  },
  reducers: {
    clearWishlist: (state) => {
      state.items = [];
      state.initialized = false;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Wishlist
      .addCase(fetchWishlist.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
        state.initialized = true;
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Toggle Wishlist
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        state.items = action.payload;
      })
      // Remove Item
      .addCase(removeFromWishlist.fulfilled, (state, action) => {
        state.items = action.payload;
      });
  },
});

export const { clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;
