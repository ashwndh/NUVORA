import { createSlice } from "@reduxjs/toolkit";

const initialWishlist = JSON.parse(localStorage.getItem('nuvora_wishlist')) || [];

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: {
    items: initialWishlist,
  },
  reducers: {
    toggleWishlist: (state, action) => {
      const itemData = action.payload; // Contains product + selectedVariant + displayImage
      const itemKey = itemData.selectedVariant
        ? `${itemData._id}-${itemData.selectedVariant.color}`
        : `${itemData._id}-default`;

      const existsIndex = state.items.findIndex(
        (item) => (item.wishlistKey || item._id) === itemKey
      );

      if (existsIndex > -1) {
        state.items.splice(existsIndex, 1);
      } else {
        state.items.push({
          ...itemData,
          wishlistKey: itemKey,
        });
      }

      localStorage.setItem('nuvora_wishlist', JSON.stringify(state.items));
    },
    removeFromWishlist: (state, action) => {
      const target = action.payload; // Can be wishlistKey or productId
      state.items = state.items.filter(
        (item) => item.wishlistKey !== target && item._id !== target
      );
      localStorage.setItem('nuvora_wishlist', JSON.stringify(state.items));
    },
  },
});

export const { toggleWishlist, removeFromWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;