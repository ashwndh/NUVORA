import {
  getPublicProductsService,
  getPublicFilterMetadataService,
  getPublicProductDetailsService,
} from '../services/userProductService.js';

/**
 * @desc    Get public product listing with search, sort, filters & pagination
 * @route   GET /api/products
 * @access  Public
 */
export const getPublicProducts = async (req, res) => {
  try {
    const { page, limit, search, category, brand, minPrice, maxPrice, sort } = req.query;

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
      message: error.message || 'Failed to fetch products',
    });
  }
};

/**
 * @desc    Get active categories and brands for filter sidebar
 * @route   GET /api/products/filters
 * @access  Public
 */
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
      message: error.message || 'Failed to fetch filter options',
    });
  }
};

/**
 * @desc    Get single product details with related recommendations
 * @route   GET /api/products/:id
 * @access  Public
 */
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
      message: error.message || 'Failed to fetch product details',
    });
  }
};