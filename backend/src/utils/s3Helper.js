import { GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import s3Client from "../config/s3.js";

const getBucketPrefix = () =>
  `https://${process.env.AWS_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/`;

// Remove ?X-Amz-... query params before saving to MongoDB
export const stripS3Query = (urlOrKey) => {
  if (!urlOrKey || typeof urlOrKey !== "string") return urlOrKey;
  if (urlOrKey.startsWith(getBucketPrefix())) {
    return urlOrKey.split("?")[0];
  }
  return urlOrKey;
};

// Extract S3 key from full S3 URL or raw key
export const extractS3Key = (urlOrKey) => {
  if (!urlOrKey || typeof urlOrKey !== "string") return null;
  if (!urlOrKey.startsWith("http")) return urlOrKey;

  const bucketPrefix = getBucketPrefix();
  if (urlOrKey.startsWith(bucketPrefix)) {
    return urlOrKey.slice(bucketPrefix.length).split("?")[0];
  }
  return null; // External URL (e.g., Google avatar)
};

// Generate temporary 1-hour Presigned GET URL for private S3 objects
export const getSignedS3Url = async (urlOrKey, expiresIn = 3600) => {
  if (!urlOrKey) return urlOrKey;
  const key = extractS3Key(urlOrKey);
  if (!key) return urlOrKey;

  const command = new GetObjectCommand({
    Bucket: process.env.AWS_BUCKET_NAME,
    Key: key,
  });
  return getSignedUrl(s3Client, command, { expiresIn });
};

export const getSignedS3Urls = async (list = []) => {
  return Promise.all((list || []).map((item) => getSignedS3Url(item)));
};

// Sign product.images and product.variants[].images
export const signProductImages = async (product) => {
  if (!product) return product;
  const obj =
    typeof product.toObject === "function"
      ? product.toObject()
      : { ...product };

  if (Array.isArray(obj.images)) {
    obj.images = await getSignedS3Urls(obj.images);
  }
  if (Array.isArray(obj.variants)) {
    obj.variants = await Promise.all(
      obj.variants.map(async (v) => ({
        ...v,
        images: Array.isArray(v.images) ? await getSignedS3Urls(v.images) : [],
      })),
    );
  }
  return obj;
};

// Sign order.items[].image
export const signOrderImages = async (order) => {
  if (!order) return order;
  const obj =
    typeof order.toObject === "function" ? order.toObject() : { ...order };
  if (Array.isArray(obj.items)) {
    obj.items = await Promise.all(
      obj.items.map(async (item) => ({
        ...item,
        image: item.image ? await getSignedS3Url(item.image) : item.image,
      })),
    );
  }
  return obj;
};
