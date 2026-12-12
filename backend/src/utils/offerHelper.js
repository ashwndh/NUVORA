import Product from "../models/productModel.js";
import Category from "../models/categoryModel.js";

export const getActiveOffersMap = async () => {
  const [products, categories] = await Promise.all([
    Product.find({ isDeleted: false, offerPercentage: { $gt: 0 } })
      .select("_id offerPercentage")
      .lean(),
    Category.find({ isDeleted: false, offerPercentage: { $gt: 0 } })
      .select("_id offerPercentage")
      .lean(),
  ]);

  const productOfferMap = {};
  const categoryOfferMap = {};

  for (const prod of products) {
    productOfferMap[prod._id.toString()] = prod.offerPercentage || 0;
  }

  for (const cat of categories) {
    categoryOfferMap[cat._id.toString()] = cat.offerPercentage || 0;
  }

  return { productOfferMap, categoryOfferMap };
};

export const getBestSalePrice = (
  regularPrice,
  existingSalePrice,
  productId,
  categoryId,
  offerMaps,
) => {
  const pid = productId?.toString();
  const cid = (categoryId?._id || categoryId)?.toString();
  const prodPct = pid ? offerMaps.productOfferMap[pid] || 0 : 0;
  const catPct = cid ? offerMaps.categoryOfferMap[cid] || 0 : 0;
  const bestOfferPct = Math.max(prodPct, catPct);

  let finalSalePrice =
    existingSalePrice && existingSalePrice < regularPrice
      ? existingSalePrice
      : null;

  if (bestOfferPct > 0 && regularPrice > 0) {
    const offerPrice = Math.round(regularPrice * (1 - bestOfferPct / 100));
    if (!finalSalePrice || offerPrice < finalSalePrice) {
      finalSalePrice = offerPrice;
    }
  }

  return { salePrice: finalSalePrice, bestOfferPct };
};

export const applyOffersToProduct = (productDoc, offerMaps) => {
  const prod = productDoc.toObject ? productDoc.toObject() : { ...productDoc };
  const pid = prod._id?.toString();
  const cid = (prod.category?._id || prod.category)?.toString();

  const top = getBestSalePrice(
    prod.regularPrice,
    prod.salePrice,
    pid,
    cid,
    offerMaps,
  );
  prod.salePrice = top.salePrice;
  prod.appliedOfferPercentage = top.bestOfferPct;

  if (Array.isArray(prod.variants) && prod.variants.length > 0) {
    prod.variants = prod.variants.map((v) => {
      const vReg = v.regularPrice > 0 ? v.regularPrice : prod.regularPrice;
      const vSale = v.regularPrice > 0 ? v.salePrice : prod.salePrice;
      const best = getBestSalePrice(vReg, vSale, pid, cid, offerMaps);
      return {
        ...v,
        salePrice: best.salePrice,
      };
    });
  }

  return prod;
};
