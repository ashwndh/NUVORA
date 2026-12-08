import mongoose from 'mongoose';

// 1. Color Variant Schema with Individual Stock
const variantSchema = new mongoose.Schema(
  {
    color: {
      type: String,
      required: [true, 'Color name is required'],
      trim: true,
    },
    colorCode: {
      type: String,
      default: '#D4AF37',
      trim: true,
    },
    stock: {
      type: Number,
      required: [true, 'Variant stock is required'],
      min: [0, 'Variant stock cannot be negative'],
      default: 0,
    },
    images: {
      type: [String],
      default: [],
    },
        sku: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
        regularPrice: {
      type: Number,
      default: null,
      min: [0, 'Variant regular price cannot be negative'],
    },
    salePrice: {
      type: Number,
      default: null,
      min: [0, 'Variant sale price cannot be negative'],
    },
        isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [100, 'Product name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    brand: {
      type: String,
      required: [true, 'Brand name is required'],
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
    },
    regularPrice: {
      type: Number,
      required: [true, 'Regular price is required'],
      min: [0, 'Regular price cannot be negative'],
    },
     salePrice: {
      type: Number,
      default: null,
      min: [0, 'Sale price cannot be negative'],
    },
    offerPercentage: {
      type: Number,
      default: 0,
      min: [0, 'Offer percentage cannot be negative'],
      max: [90, 'Offer percentage cannot exceed 90%'],
    },
    // Color Variants with individual stock
    variants: {
      type: [variantSchema],
      default: [],
    },
    // Total aggregated stock (Sum of all variants, or direct stock if no variants)
    stock: {
      type: Number,
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    // Multiple images (Minimum 3 images required by specifications)
    images: {
      type: [String],
      validate: {
        validator: function (v) {
          return Array.isArray(v) && v.length >= 3;
        },
        message: 'Product must have at least 3 images',
      },
      required: [true, 'At least 3 product images are required'],
    },
    // Soft delete / List-Unlist status
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically recalculate total stock from variants before saving
productSchema.pre('save', function () {
  if (this.variants && this.variants.length > 0) {
    this.stock = this.variants.reduce((total, v) => total + (Number(v.stock) || 0), 0);
  }
});

// Indexes for high-speed searching & sorting
productSchema.index({ name: 'text', brand: 'text' });
productSchema.index({ category: 1 });
productSchema.index({ createdAt: -1 });

const Product = mongoose.model('Product', productSchema);

export default Product;