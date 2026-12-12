import Product from "../models/productModel.js";
import Category from "../models/categoryModel.js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import s3Client from "../config/s3.js";
import {
  getSignedS3Urls,
  signProductImages,
  stripS3Query,
} from "../utils/s3Helper.js";

// Upload cropped images to S3 and return their URLs.
export const uploadProductImagesService = async (files) => {
  if (!files || files.length === 0) {
    throw new Error("Please select images to upload");
  }

  const uploadPromises = files.map(async (file) => {
    const fileExt = file.originalname
      ? file.originalname.split(".").pop()
      : "jpeg";
    const fileName = `products/${Date.now()}-${Math.round(Math.random() * 1e9)}.${fileExt}`;

    const uploadParams = {
      Bucket: process.env.AWS_BUCKET_NAME,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype || "image/jpeg",
    };

    await s3Client.send(new PutObjectCommand(uploadParams));

    return `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;
  });

  const rawUrls = await Promise.all(uploadPromises);
  return getSignedS3Urls(rawUrls);
};

// Create product and validate images, prices, stock & category.
export const createProductService = async ({
  name,
  description,
  brand,
  category,
  regularPrice,
  salePrice,
  offerPercentage = 0,
  stock,
  images,
  variants = [],
}) => {
  const cleanName = name?.trim();
  if (!cleanName) throw new Error("Product name is required");
  if (cleanName.length < 3)
    throw new Error("Product name must be at least 3 characters");

  // Verify unique product name
  const existingProduct = await Product.findOne({
    name: { $regex: new RegExp(`^${cleanName}$`, "i") },
  });
  if (existingProduct) throw new Error(`Product "${cleanName}" already exists`);

  // Verify category exists
  const existingCategory = await Category.findById(category);
  if (!existingCategory) throw new Error("Selected category does not exist");

  // Validate images count (Specification: minimum 3 images)
  if (!Array.isArray(images) || images.length < 3) {
    throw new Error("Product must have at least 3 images");
  }

  if (Array.isArray(variants) && variants.length > 0) {
    const invalidVariant = variants.find(
      (v) => !Array.isArray(v.images) || v.images.length < 3,
    );
    if (invalidVariant) {
      throw new Error(
        `Each color edition must have at least 3 images ("${invalidVariant.color}" has ${invalidVariant.images?.length || 0})`,
      );
    }
  }

  // Validate prices
  const regPrice = Number(regularPrice);
  if (isNaN(regPrice) || regPrice <= 0) {
    throw new Error("Regular price must be a valid positive number");
  }

  let slPrice = null;
  if (salePrice !== undefined && salePrice !== null && salePrice !== "") {
    slPrice = Number(salePrice);
    if (isNaN(slPrice) || slPrice < 0) {
      throw new Error("Sale price cannot be negative");
    }
    if (slPrice >= regPrice) {
      throw new Error("Sale price must be less than regular price");
    }
  }

  const offerPct =
    offerPercentage === "" ||
    offerPercentage === undefined ||
    offerPercentage === null
      ? 0
      : Number(offerPercentage);
  if (isNaN(offerPct) || offerPct < 0 || offerPct > 90) {
    throw new Error("Offer percentage must be between 0 and 90");
  }

  // Validate stock
  const stockQty = Number(stock);
  if (isNaN(stockQty) || stockQty < 0) {
    throw new Error("Stock quantity cannot be negative");
  }

  const product = await Product.create({
    name: cleanName,
    description: description?.trim() || "",
    brand: brand?.trim() || "",
    category,
    regularPrice: regPrice,
    salePrice: slPrice,
    offerPercentage: offerPct,
    stock: stockQty,
    variants: Array.isArray(variants)
      ? variants.map((v) => ({
          ...v,
          images: Array.isArray(v.images) ? v.images.map(stripS3Query) : [],
        }))
      : [],
    images: images.map(stripS3Query),
    isDeleted: false,
  });

  return signProductImages(product);
};

// Fetch admin products with search, filters & pagination.
export const getProductsAdminService = async ({
  page = 1,
  limit = 8,
  search = "",
  category = "",
}) => {
  const pageNumber = Math.max(1, parseInt(page, 10) || 1);
  const limitNumber = Math.max(1, parseInt(limit, 10) || 8);
  const skip = (pageNumber - 1) * limitNumber;

  const query = {};

  // Search by name or brand
  if (search && search.trim() !== "") {
    const searchRegex = { $regex: search.trim(), $options: "i" };
    query.$or = [{ name: searchRegex }, { brand: searchRegex }];
  }

  // Filter by category
  if (category && category !== "all") {
    query.category = category;
  }

  // Descending sort (createdAt: -1 -> newest first)
  const [products, totalProducts] = await Promise.all([
    Product.find(query)
      .populate("category", "name isDeleted offerPercentage")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber),
    Product.countDocuments(query),
  ]);

  const totalPages = Math.ceil(totalProducts / limitNumber) || 1;
  const signedProducts = await Promise.all(products.map(signProductImages));

  return {
    products: signedProducts,
    totalProducts,
    totalPages,
    currentPage: pageNumber,
    limit: limitNumber,
  };
};

// 4. Get Single Product by ID
export const getProductByIdService = async (productId) => {
  const product = await Product.findById(productId).populate(
    "category",
    "name isDeleted offerPercentage",
  );
  if (!product) throw new Error("Product not found");
  return signProductImages(product);
};

// 5. Update Product (Edit)
export const updateProductService = async (productId, updateData) => {
  const product = await Product.findById(productId);
  if (!product) throw new Error("Product not found");

  if (updateData.name) {
    const cleanName = updateData.name.trim();
    const duplicate = await Product.findOne({
      _id: { $ne: productId },
      name: { $regex: new RegExp(`^${cleanName}$`, "i") },
    });
    if (duplicate)
      throw new Error(
        `Another product with name "${cleanName}" already exists`,
      );
    product.name = cleanName;
  }

  if (updateData.description !== undefined)
    product.description = updateData.description.trim();
  if (updateData.brand !== undefined) product.brand = updateData.brand.trim();

  if (updateData.category) {
    const existingCategory = await Category.findById(updateData.category);
    if (!existingCategory) throw new Error("Selected category does not exist");
    product.category = updateData.category;
  }

  if (updateData.regularPrice !== undefined) {
    const regPrice = Number(updateData.regularPrice);
    if (isNaN(regPrice) || regPrice <= 0)
      throw new Error("Invalid regular price");
    product.regularPrice = regPrice;
  }

  if (updateData.salePrice !== undefined) {
    if (updateData.salePrice === "" || updateData.salePrice === null) {
      product.salePrice = null;
    } else {
      const slPrice = Number(updateData.salePrice);
      if (isNaN(slPrice) || slPrice < 0) throw new Error("Invalid sale price");
      if (slPrice >= product.regularPrice) {
        throw new Error("Sale price must be less than regular price");
      }
      product.salePrice = slPrice;
    }
  }

  if (updateData.offerPercentage !== undefined) {
    const offerPct =
      updateData.offerPercentage === "" || updateData.offerPercentage === null
        ? 0
        : Number(updateData.offerPercentage);
    if (isNaN(offerPct) || offerPct < 0 || offerPct > 90) {
      throw new Error("Offer percentage must be between 0 and 90");
    }
    product.offerPercentage = offerPct;
  }

  if (updateData.stock !== undefined) {
    const stockQty = Number(updateData.stock);
    if (isNaN(stockQty) || stockQty < 0)
      throw new Error("Stock cannot be negative");
    product.stock = stockQty;
  }
  if (updateData.variants !== undefined) {
    if (Array.isArray(updateData.variants) && updateData.variants.length > 0) {
      const invalidVariant = updateData.variants.find(
        (v) => !Array.isArray(v.images) || v.images.length < 3,
      );
      if (invalidVariant) {
        throw new Error(
          `Each color edition must have at least 3 images ("${invalidVariant.color}" has ${invalidVariant.images?.length || 0})`,
        );
      }
    }
    product.variants = Array.isArray(updateData.variants)
      ? updateData.variants.map((v) => ({
          ...v,
          images: Array.isArray(v.images) ? v.images.map(stripS3Query) : [],
        }))
      : [];
    product.markModified("variants"); // Tells Mongoose to save updated variant numbers
  }

  if (updateData.images) {
    if (!Array.isArray(updateData.images) || updateData.images.length < 3) {
      throw new Error("Product must have at least 3 images");
    }
    product.images = updateData.images.map(stripS3Query);
  }

  await product.save();
  return signProductImages(product);
};

// 6. Soft Delete / Toggle Product Status (List - Unlist)
export const toggleProductStatusService = async (productId) => {
  const product = await Product.findById(productId);
  if (!product) throw new Error("Product not found");

  product.isDeleted = !product.isDeleted;
  await product.save();

  return {
    product,
    status: product.isDeleted ? "Unlisted" : "Listed",
  };
};

// Quick Inventory / Stock Update
export const updateProductStockService = async (
  productId,
  { stock, variants },
) => {
  const product = await Product.findById(productId);
  if (!product) throw new Error("Product not found");

  if (Array.isArray(variants) && variants.length > 0) {
    product.variants = product.variants.map((existingVar) => {
      const incoming = variants.find(
        (v) => v._id?.toString() === existingVar._id.toString(),
      );
      if (incoming !== undefined) {
        existingVar.stock = Math.max(0, parseInt(incoming.stock, 10) || 0);
      }
      return existingVar;
    });
    product.stock = product.variants.reduce(
      (sum, v) => sum + (v.stock || 0),
      0,
    );
    product.markModified("variants");
  } else {
    const qty = parseInt(stock, 10);
    if (isNaN(qty) || qty < 0) throw new Error("Stock cannot be negative");
    product.stock = qty;
  }

  await product.save();
  return product;
};
