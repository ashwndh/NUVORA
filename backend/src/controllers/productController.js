import {
  uploadProductImagesService,
  createProductService,
  getProductsAdminService,
  getProductByIdService,
  updateProductService,
  toggleProductStatusService,
  updateProductStockService,
} from "../services/productService.js";

// Upload multiple product images to S3

export const uploadProductImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No image files uploaded",
      });
    }

    const imageUrls = await uploadProductImagesService(req.files);

    res.status(200).json({
      success: true,
      message: "Images uploaded to S3 successfully",
      images: imageUrls,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Image upload failed",
    });
  }
};

//Create a new Product

export const createProduct = async (req, res) => {
  try {
    const product = await createProductService(req.body);

    res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create product",
    });
  }
};

//Get all products for admin with search, filter, pagination

export const getAllProductsAdmin = async (req, res) => {
  try {
    const { page, limit, search, category } = req.query;
    const result = await getProductsAdminService({
      page,
      limit,
      search,
      category,
    });

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch products",
    });
  }
};

// Get single product by ID

export const getProductById = async (req, res) => {
  try {
    const product = await getProductByIdService(req.params.id);

    res.status(200).json({
      success: true,
      product,
    });
  } catch (error) {
    res.status(404).json({
      success: false,
      message: error.message || "Product not found",
    });
  }
};

//  Update product
export const updateProduct = async (req, res) => {
  try {
    const product = await updateProductService(req.params.id, req.body);

    res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update product",
    });
  }
};

//Toggle soft delete status (List - Unlist)

export const toggleProductStatus = async (req, res) => {
  try {
    const result = await toggleProductStatusService(req.params.id);

    res.status(200).json({
      success: true,
      message: `Product ${result.status.toLowerCase()} successfully`,
      ...result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update product status",
    });
  }
};

export const updateProductStock = async (req, res) => {
  try {
    const product = await updateProductStockService(req.params.id, req.body);
    res.status(200).json({
      success: true,
      message: "Inventory stock updated successfully",
      product,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to update stock",
    });
  }
};
