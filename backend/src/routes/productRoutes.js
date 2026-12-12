import express from "express";
import {
  getPublicProducts,
  getPublicFilterMetadata,
  getPublicProductDetails,
} from "../controllers/userProductController.js";

const router = express.Router();

// 1. Get public product listing with search, sort, filter & pagination
router.get("/", getPublicProducts);

// 2. Get active categories and brands for filter sidebar
router.get("/filters", getPublicFilterMetadata);

// 3. Get single product details by ID (with related recommendations)
router.get("/:id", getPublicProductDetails);

export default router;
