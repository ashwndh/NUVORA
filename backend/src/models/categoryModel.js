import mongoose from 'mongoose'
 const categorySchema = new mongoose.Schema(
    {
        name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      unique: true,
      maxlength: [50, 'Category name cannot exceed 50 characters'],
    },
         description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Description cannot exceed 500 characters'],
    },
    offerPercentage: {
      type: Number,
      default: 0,
      min: [0, 'Offer percentage cannot be negative'],
      max: [90, 'Offer percentage cannot exceed 90%'],
    },
    // Soft delete / List-Unlist status
    isDeleted: {
      type: Boolean,
      default: false,
    },
 },
  {
    timestamps: true, // creates createdAt and updatedAt automatically (useful for descending sort)
  }
)

// Indexing for high-speed search and descending sorting
categorySchema.index({ name: 'text' });
categorySchema.index({ createdAt: -1 });

const Category = mongoose.model('Category', categorySchema);
export default Category;