import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api from "../../api/axios";
import { removeFromWishlist } from "./wishlistSlice";

// 1. Fetch Cart from Backend
export const fetchCart = createAsyncThunk(
  "cart/fetchCart",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/cart");
      return response.data.cart;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to fetch bag",
      );
    }
  },
  {
    condition: (_, { getState }) => !getState().cart.loading,
  },
);

// 2. Add Item to Cart (also removes from wishlist)
export const addToCart = createAsyncThunk(
  "cart/addToCart",
  async (
    { productId, quantity, color, colorCode, image },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const response = await api.post("/cart/add", {
        productId,
        quantity,
        color,
        colorCode,
        image,
      });
      dispatch(removeFromWishlist(productId));
      return response.data.cart;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to add to bag",
      );
    }
  },
);

// 3. Update Item Quantity
export const updateCartQuantity = createAsyncThunk(
  "cart/updateQuantity",
  async ({ productId, quantity, color }, { rejectWithValue }) => {
    try {
      const response = await api.put("/cart/update", {
        productId,
        quantity,
        color,
      });
      return response.data.cart;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to update quantity",
      );
    }
  },
);

// 4. Remove Item from Cart
export const removeFromCart = createAsyncThunk(
  "cart/removeFromCart",
  async (productId, { rejectWithValue }) => {
    try {
      const response = await api.delete(`/cart/remove/${productId}`);
      return response.data.cart;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to remove item",
      );
    }
  },
);

// 5. Clear Entire Cart
export const clearCart = createAsyncThunk(
  "cart/clearCart",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.delete("/cart/clear");
      return response.data.cart;
    } catch (err) {
      return rejectWithValue(
        err.response?.data?.message || "Failed to clear bag",
      );
    }
  },
);

const initialState = {
  items: [],
  subtotal: 0,
  totalItems: 0,
  hasOutOfStock: false,
  hasUnlisted: false,
  loading: false,
  actionLoading: false,
  initialized: false,
  error: null,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    resetCartState: () => initialState,
  },
  extraReducers: (builder) => {
    // Fetch Cart
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.initialized = true;
        state.items = action.payload.items || [];
        state.subtotal = action.payload.subtotal || 0;
        state.totalItems = action.payload.totalItems || 0;
        state.hasOutOfStock = action.payload.hasOutOfStock || false;
        state.hasUnlisted = action.payload.hasUnlisted || false;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Add to Cart
    builder
      .addCase(addToCart.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.items = action.payload.items || [];
        state.subtotal = action.payload.subtotal || 0;
        state.totalItems = action.payload.totalItems || 0;
        state.hasOutOfStock = action.payload.hasOutOfStock || false;
        state.hasUnlisted = action.payload.hasUnlisted || false;
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });

    // Update Quantity
    builder
      .addCase(updateCartQuantity.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(updateCartQuantity.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.items = action.payload.items || [];
        state.subtotal = action.payload.subtotal || 0;
        state.totalItems = action.payload.totalItems || 0;
        state.hasOutOfStock = action.payload.hasOutOfStock || false;
        state.hasUnlisted = action.payload.hasUnlisted || false;
      })
      .addCase(updateCartQuantity.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });

    // Remove from Cart
    builder
      .addCase(removeFromCart.pending, (state) => {
        state.actionLoading = true;
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.actionLoading = false;
        state.items = action.payload.items || [];
        state.subtotal = action.payload.subtotal || 0;
        state.totalItems = action.payload.totalItems || 0;
        state.hasOutOfStock = action.payload.hasOutOfStock || false;
        state.hasUnlisted = action.payload.hasUnlisted || false;
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload;
      });

    // Clear Cart
    builder.addCase(clearCart.fulfilled, (state) => {
      state.items = [];
      state.subtotal = 0;
      state.totalItems = 0;
      state.hasOutOfStock = false;
      state.hasUnlisted = false;
    });
  },
});

export const { resetCartState } = cartSlice.actions;
export default cartSlice.reducer;
