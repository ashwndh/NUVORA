import {
  getPublicProductsService,
  getPublicFilterMetadataService,
  getPublicProductDetailsService,
} from "../services/userProductService.js";

//Get public product listing with search, sort, filters & pagination

export const getPublicProducts = async (req, res) => {
  try {
    const { page, limit, search, category, brand, minPrice, maxPrice, sort } =
      req.query;

    const result = await getPublicProductsService({
      page,
      limit,
      search,
      category,
      brand,
      minPrice,
      maxPrice,
      sort,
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

//Get active categories and brands for filter sidebar

export const getPublicFilterMetadata = async (req, res) => {
  try {
    const metadata = await getPublicFilterMetadataService();

    res.status(200).json({
      success: true,
      ...metadata,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch filter options",
    });
  }
};

//Get single product details with related recommendations

export const getPublicProductDetails = async (req, res) => {
  try {
    const data = await getPublicProductDetailsService(req.params.id);

    res.status(200).json({
      success: true,
      ...data,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to fetch product details",
    });
  }
};
