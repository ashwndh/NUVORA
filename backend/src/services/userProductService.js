import Product from "../models/productModel.js";
import { getSignedS3Url, signProductImages } from "../utils/s3Helper.js";
import {
  getActiveOffersMap,
  applyOffersToProduct,
} from "../utils/offerHelper.js";
import Category from "../models/categoryModel.js";
import Brand from "../models/brandModel.js";
import Order from "../models/orderModel.js";

// Fetch products with search, sort, filter & pagination; hide unlisted items.
export const getPublicProductsService = async ({
  page = 1,
  limit = 9,
  search = "",
  category = "",
  brand = "",
  minPrice = "",
  maxPrice = "",
  sort = "newest",
}) => {
  const pageNumber = Math.max(1, parseInt(page, 10) || 1);
  const limitNumber = Math.max(1, parseInt(limit, 10) || 9);
  const skip = (pageNumber - 1) * limitNumber;

  //1.fetch all active categories
  const activeCategories = await Category.find({ isDeleted: false }).select(
    "_id",
  );
  const activeCategoryIds = activeCategories.map((c) => c._id);

  //2.building query for the active products
  const query = {
    isDeleted: false,
    category: { $in: activeCategoryIds },
  };

  //search by name or brand
  if (search && search.trim() !== "") {
    const searchRegex = { $regex: search.trim(), $options: "i" };
    query.$or = [{ name: searchRegex }, { brand: searchRegex }];
  }
  //category filter
  if (category && category !== "all") {
    query.category = category;
  }
  //brand filter
  if (brand && brand !== "all") {
    query.brand = { $regex: new RegExp(`^${brand.trim()}$`, "i") };
  }

  //price range filter
  if (minPrice !== "" || maxPrice !== "") {
    query.regularPrice = {};
    if (minPrice !== "" && !isNaN(Number(minPrice))) {
      query.regularPrice.$gte = Number(minPrice);
    }
    if (maxPrice !== "" && !isNaN(Number(maxPrice))) {
      query.regularPrice.$lte = Number(maxPrice);
    }
  }

  //3.sorting options
  let sortOption = { createdAt: -1 }; //newest first

  switch (sort) {
    case "price-asc":
      sortOption = { regularPrice: 1 };
      break;
    case "price-desc":
      sortOption = { regularPrice: -1 };
      break;
    case "name-asc":
      sortOption = { name: 1 };
      break;
    case "name-desc":
      sortOption = { name: -1 };
      break;
    default:
      sortOption = { createdAt: -1 };
      break;
  }

  if (sort === "best_selling") {
    const [salesAgg, allMatched, offerMaps] = await Promise.all([
      Order.aggregate([
        { $match: { orderStatus: { $ne: "Cancelled" } } },
        { $unwind: "$items" },
        { $match: { "items.itemStatus": "Active" } },
        {
          $group: {
            _id: "$items.product",
            totalSold: { $sum: "$items.quantity" },
          },
        },
        { $sort: { totalSold: -1 } },
      ]),
      Product.find(query).populate("category", "name").sort({ createdAt: -1 }),
      getActiveOffersMap(),
    ]);

    const soldMap = new Map(
      salesAgg.map((s) => [s._id?.toString(), s.totalSold]),
    );
    const sorted = [...allMatched].sort(
      (a, b) =>
        (soldMap.get(b._id.toString()) || 0) -
        (soldMap.get(a._id.toString()) || 0),
    );

    const paginated = sorted.slice(skip, skip + limitNumber);
    const products = await Promise.all(
      paginated.map((p) =>
        signProductImages(applyOffersToProduct(p, offerMaps)),
      ),
    );
    return {
      products,
      totalProducts: sorted.length,
      totalPages: Math.ceil(sorted.length / limitNumber) || 1,
      currentPage: pageNumber,
      limit: limitNumber,
    };
  }

  //4.execute queries
  const [rawProducts, totalProducts, offerMaps] = await Promise.all([
    Product.find(query)
      .populate("category", "name")
      .sort(sortOption)
      .skip(skip)
      .limit(limitNumber),
    Product.countDocuments(query),
    getActiveOffersMap(),
  ]);

  const products = await Promise.all(
    rawProducts.map((p) =>
      signProductImages(applyOffersToProduct(p, offerMaps)),
    ),
  );
  const totalPages = Math.ceil(totalProducts / limitNumber) || 1;
  return {
    products,
    totalProducts,
    totalPages,
    currentPage: pageNumber,
    limit: limitNumber,
  };
};

// Fetch active categories with product images and brand descriptions.
export const getPublicFilterMetadataService = async () => {
  const [rawCategories, rawProductBrands, brandDocs] = await Promise.all([
    Category.find({ isDeleted: false })
      .select("_id name description")
      .sort({ createdAt: -1 }),
    Product.distinct("brand", { isDeleted: false }),
    Brand.find({ isDeleted: false })
      .select("_id name description")
      .sort({ name: 1 }),
  ]);

  // Combine Brand collection details with active product brands
  const brandMap = new Map();
  brandDocs.forEach((b) =>
    brandMap.set(b.name.toLowerCase(), {
      name: b.name,
      description: b.description,
    }),
  );

  const brands = rawProductBrands.filter(Boolean).map((brandName) => {
    const existing = brandMap.get(brandName.toLowerCase());
    return existing || { name: brandName, description: "" };
  });

  // Attach the first product's image to each category
  const categories = await Promise.all(
    rawCategories.map(async (cat) => {
      const firstProduct = await Product.findOne({
        category: cat._id,
        isDeleted: false,
      })
        .select("images")
        .sort({ createdAt: -1 });

      return {
        _id: cat._id,
        name: cat.name,
        description: cat.description,
        image: firstProduct?.images?.[0]
          ? await getSignedS3Url(firstProduct.images[0])
          : null,
      };
    }),
  );

  const heroVideoUrl = await getSignedS3Url("videos/watch-hero.mp4");

  return {
    categories,
    brands,
    heroVideoUrl,
  };
};
//3.get single product details

export const getPublicProductDetailsService = async (productId) => {
  const product = await Product.findById(productId).populate(
    "category",
    "name isDeleted",
  );

  if (!product || product.isDeleted) {
    const error = new Error("Product not available or unlisted");
    error.statusCode = 404;
    throw error;
  }
  if (product.category && product.category.isDeleted) {
    const error = new Error("Product category is currently unlisted");
    error.statusCode = 404;
    throw error;
  }
  // Recommendations: Brand -> Category -> Vault.
  let relatedProducts = [];

  // Priority 1: Recommend products from the same brand.
  if (product.brand && product.brand.trim() !== "") {
    const brandRegex = new RegExp(`^${product.brand.trim()}$`, "i");
    relatedProducts = await Product.find({
      _id: { $ne: product._id },
      brand: { $regex: brandRegex },
      isDeleted: false,
    })
      .limit(4)
      .select("name brand regularPrice salePrice images stock");
  }

  // Priority 2: Fill with same-category products.
  if (relatedProducts.length < 4 && product.category?._id) {
    const existingIds = [product._id, ...relatedProducts.map((p) => p._id)];
    const categoryMatches = await Product.find({
      _id: { $nin: existingIds },
      category: product.category._id,
      isDeleted: false,
    })
      .limit(4 - relatedProducts.length)
      .select("name brand regularPrice salePrice images stock");

    relatedProducts = [...relatedProducts, ...categoryMatches];
  }

  // Fill remaining slots with other active products.
  if (relatedProducts.length < 4) {
    const existingIds = [product._id, ...relatedProducts.map((p) => p._id)];
    const fallbackMatches = await Product.find({
      _id: { $nin: existingIds },
      isDeleted: false,
    })
      .limit(4 - relatedProducts.length)
      .select("name brand regularPrice salePrice images stock");

    relatedProducts = [...relatedProducts, ...fallbackMatches];
  }
  // Fetch brand story / description if available
  const brandInfo = product.brand
    ? await Brand.findOne({
        name: { $regex: new RegExp(`^${product.brand.trim()}$`, "i") },
        isDeleted: false,
      }).select("name description")
    : null;

  const offerMaps = await getActiveOffersMap();
  const signedProduct = await signProductImages(
    applyOffersToProduct(product, offerMaps),
  );
  const signedRelated = await Promise.all(
    relatedProducts.map((rp) =>
      signProductImages(applyOffersToProduct(rp, offerMaps)),
    ),
  );
  return {
    product: signedProduct,
    brandInfo,
    relatedProducts: signedRelated,
  };
};
