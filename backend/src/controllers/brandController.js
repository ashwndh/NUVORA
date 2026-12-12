import {
  createBrandService,
  getAllBrandsService,
  getBrandByIdService,
  updateBrandService,
  toggleBrandStatusService,
} from "../services/brandService.js";

export const createBrand = async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!name || name.trim() === "") {
      return res
        .status(400)
        .json({ success: false, message: "Brand name is required" });
    }
    const brand = await createBrandService({ name, description });
    res
      .status(201)
      .json({ success: true, message: "Brand created successfully", brand });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to create brand",
    });
  }
};

export const getAllBrands = async (req, res) => {
  try {
    const { page, limit, search } = req.query;
    const result = await getAllBrandsService({ page, limit, search });
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    res
      .status(500)
      .json({
        success: false,
        message: error.message || "Failed to fetch brands",
      });
  }
};

export const getBrandById = async (req, res) => {
  try {
    const brand = await getBrandByIdService(req.params.id);
    res.status(200).json({ success: true, brand });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to fetch brand",
    });
  }
};

export const updateBrand = async (req, res) => {
  try {
    const { name, description } = req.body;
    const brand = await updateBrandService(req.params.id, {
      name,
      description,
    });
    res
      .status(200)
      .json({ success: true, message: "Brand updated successfully", brand });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update brand",
    });
  }
};

export const toggleBrandStatus = async (req, res) => {
  try {
    const brand = await toggleBrandStatusService(req.params.id);
    const action = brand.isDeleted ? "unlisted" : "restored";
    res.status(200).json({
      success: true,
      message: `Brand successfully ${action}`,
      brand,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to toggle brand status",
    });
  }
};
