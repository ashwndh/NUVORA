import Brand from "../models/brandModel.js";
import Product from "../models/productModel.js";
// 1. Create Brand with validation and duplicate prevention
export const createBrandService = async ({ name, description }) => {
  const cleanName = name.trim();

  // Validate letters existence
  if (!/[a-zA-Z]/.test(cleanName)) {
    const error = new Error("Brand name must contain valid letters.");
    error.statusCode = 400;
    throw error;
  }

  // Case-insensitive duplicate check
  const existing = await Brand.findOne({
    name: new RegExp(`^${cleanName}$`, "i"),
  });

  if (existing) {
    const error = new Error("A brand with this name already exists.");
    error.statusCode = 400;
    throw error;
  }

  const brand = await Brand.create({
    name: cleanName,
    description: description ? description.trim() : "",
  });

  return brand;
};

// 2. Get All Brands with Pagination, Search & Descending Sort
export const getAllBrandsService = async ({
  page = 1,
  limit = 10,
  search = "",
}) => {
  const pageNumber = Math.max(1, parseInt(page, 10) || 1);
  const limitNumber = Math.max(1, parseInt(limit, 10) || 10);
  const skip = (pageNumber - 1) * limitNumber;

  const query = {};
  if (search && search.trim() !== "") {
    query.name = { $regex: search.trim(), $options: "i" };
  }

  const [rawBrands, totalBrands] = await Promise.all([
    Brand.find(query).sort({ createdAt: -1 }).skip(skip).limit(limitNumber),
    Brand.countDocuments(query),
  ]);

  // Count active products associated with each brand
  const brands = await Promise.all(
    rawBrands.map(async (brand) => {
      const productCount = await Product.countDocuments({
        brand: { $regex: new RegExp(`^${brand.name.trim()}$`, "i") },
        isDeleted: false,
      });

      return {
        ...brand.toObject(),
        productCount,
      };
    }),
  );

  const totalPages = Math.ceil(totalBrands / limitNumber) || 1;

  return {
    brands,
    totalBrands,
    totalPages,
    currentPage: pageNumber,
    limit: limitNumber,
  };
};

// 3. Get Single Brand by ID
export const getBrandByIdService = async (brandId) => {
  const brand = await Brand.findById(brandId);
  if (!brand) {
    const error = new Error("Brand not found.");
    error.statusCode = 404;
    throw error;
  }
  return brand;
};

// 4. Update Brand
export const updateBrandService = async (brandId, { name, description }) => {
  const cleanName = name.trim();

  if (!/[a-zA-Z]/.test(cleanName)) {
    const error = new Error("Brand name must contain valid letters.");
    error.statusCode = 400;
    throw error;
  }

  // Check duplicate on other brands
  const duplicate = await Brand.findOne({
    _id: { $ne: brandId },
    name: new RegExp(`^${cleanName}$`, "i"),
  });

  if (duplicate) {
    const error = new Error("Another brand with this name already exists.");
    error.statusCode = 400;
    throw error;
  }

  const brand = await Brand.findByIdAndUpdate(
    brandId,
    {
      name: cleanName,
      description: description ? description.trim() : "",
    },
    { new: true, runValidators: true },
  );

  if (!brand) {
    const error = new Error("Brand not found.");
    error.statusCode = 404;
    throw error;
  }

  return brand;
};

// 5. Toggle Soft Delete Status
export const toggleBrandStatusService = async (brandId) => {
  const brand = await Brand.findById(brandId);
  if (!brand) {
    const error = new Error("Brand not found.");
    error.statusCode = 404;
    throw error;
  }

  brand.isDeleted = !brand.isDeleted;
  await brand.save();

  return brand;
};
