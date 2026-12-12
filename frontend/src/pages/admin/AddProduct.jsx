import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Upload,
  X,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import Cropper from "react-easy-crop";
import toast from "react-hot-toast";
import api from "../../api/axios";
import AdminLayout from "./AdminLayout";
import getCroppedImg from "../../utils/cropImage";

const AddProduct = () => {
  const navigate = useNavigate();

  // Categories list for dropdown
  const [categories, setCategories] = useState([]);

  //brand list for dropdown
  const [brands, setBrands] = useState([]);

  // Form Fields State
  const [formData, setFormData] = useState({
    name: "",
    brand: "",
    category: "",
    description: "",
    regularPrice: "",
    salePrice: "",
    offerPercentage: "",
    stock: "",
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Selected & Cropped Images State (Stores File objects)
  const [croppedImages, setCroppedImages] = useState([]);

  // Cropper Modal States
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [queueFiles, setQueueFiles] = useState([]);
  const [activeCropTarget, setActiveCropTarget] = useState("general");
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [currentCropImageSrc, setCurrentCropImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  // Color Variants
  const [variants, setVariants] = useState([]);
  const [newColorName, setNewColorName] = useState("");
  const [newColorCode, setNewColorCode] = useState("#D4AF37");
  const [newColorStock, setNewColorStock] = useState("");

  // 1. Fetch Categories and brands for Dropdown
  useEffect(() => {
    const fetchDropdownData = async () => {
      try {
        const [catRes, brandRes] = await Promise.all([
          api.get("/admin/categories?limit=100"),
          api.get("/admin/brands?limit=100"),
        ]);

        if (catRes.data.success) {
          setCategories(catRes.data.categories.filter((c) => !c.isDeleted));
        }
        if (brandRes.data.success) {
          setBrands(brandRes.data.brands.filter((b) => !b.isDeleted));
        }
      } catch {
        toast.error("Failed to load categories or brands");
      }
    };
    fetchDropdownData();
  }, []);

  // 2. Handle File Selection (Triggers Image Cropper Queue)
  const handleFileChange = (e, target = "general") => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validImages = files.filter((f) => f.type.startsWith("image/"));
    if (validImages.length === 0) {
      toast.error("Please select valid image files (JPG, PNG, WEBP)");
      return;
    }

    setActiveCropTarget(target);
    setQueueFiles(validImages);
    setCurrentFileIndex(0);
    loadNextImageForCrop(validImages[0]);
    e.target.value = "";
  };

  // Load image into cropper
  const loadNextImageForCrop = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCurrentCropImageSrc(url);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropModalOpen(true);
  };

  // Save Cropped coordinates from Cropper
  const onCropComplete = (_, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  // 3. Confirm Crop & Add to Cropped Images List
  const handleApplyCrop = async () => {
    try {
      const currentFile = queueFiles[currentFileIndex];
      const croppedFile = await getCroppedImg(
        currentCropImageSrc,
        croppedAreaPixels,
        currentFile.name || `product-${Date.now()}.jpeg`,
        800, // 800x800 square luxury watch resolution
      );

      // Create preview URL
      const previewUrl = URL.createObjectURL(croppedFile);
      setCroppedImages((prev) => [
        ...prev,
        { file: croppedFile, preview: previewUrl, name: croppedFile.name },
      ]);

      // If uploaded from inside a specific variant, attach directly to that variant
      if (typeof activeCropTarget === "number") {
        setVariants((prev) =>
          prev.map((v, i) =>
            i === activeCropTarget
              ? { ...v, images: [...(v.images || []), previewUrl] }
              : v,
          ),
        );
      }

      // If there are more files in queue, advance to next
      const nextIndex = currentFileIndex + 1;
      if (nextIndex < queueFiles.length) {
        setCurrentFileIndex(nextIndex);
        loadNextImageForCrop(queueFiles[nextIndex]);
      } else {
        // Queue finished
        setCropModalOpen(false);
        setCurrentCropImageSrc(null);
        setQueueFiles([]);
        if (formErrors.images) {
          setFormErrors((prev) => ({ ...prev, images: "" }));
        }
      }
    } catch (err) {
      toast.error("Failed to crop image");
    }
  };

  // Cancel Crop Modal
  const handleCancelCrop = () => {
    setCropModalOpen(false);
    setCurrentCropImageSrc(null);
    setQueueFiles([]);
  };

  // 4. Remove a Cropped Image
  const handleRemoveImage = (indexToRemove) => {
    const removedImg = croppedImages[indexToRemove];
    setCroppedImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    if (removedImg) {
      setVariants((prev) =>
        prev.map((v) => ({
          ...v,
          images: (v.images || []).filter((id) => id !== removedImg.preview),
        })),
      );
    }
  };

  const handleRemoveVariantImage = (variantIdx, previewUrl) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === variantIdx
          ? {
              ...v,
              images: (v.images || []).filter((url) => url !== previewUrl),
            }
          : v,
      ),
    );
    setCroppedImages((prev) =>
      prev.filter((img) => img.preview !== previewUrl),
    );
  };

  // Set a variant as the Default Variant
  const handleSetDefaultVariant = (targetIdx) => {
    setVariants((prev) =>
      prev.map((v, i) => ({ ...v, isDefault: i === targetIdx })),
    );
  };

  // Move chosen image to index 0 so it becomes the variant's Thumbnail
  const handleSetVariantThumbnail = (variantIdx, imgUrl) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== variantIdx) return v;
        const others = (v.images || []).filter((url) => url !== imgUrl);
        return { ...v, images: [imgUrl, ...others] };
      }),
    );
  };

  // Add a new color variant
  const handleAddVariant = (
    colorName = newColorName,
    colorCode = newColorCode,
    initialStock = newColorStock,
  ) => {
    const cleanName = colorName.trim();
    if (!cleanName) {
      toast.error("Color name is required");
      return;
    }
    if (
      variants.some((v) => v.color.toLowerCase() === cleanName.toLowerCase())
    ) {
      toast.error(`Color "${cleanName}" already added`);
      return;
    }

    const stockNum = Math.max(0, parseInt(initialStock, 10) || 0);
    const updated = [
      ...variants,
      { color: cleanName, colorCode, stock: stockNum, images: [] },
    ];
    setVariants(updated);
    setNewColorName("");
    setNewColorStock("");

    // Automatically update total stock
    const total = updated.reduce((sum, v) => sum + v.stock, 0);
    setFormData((prev) => ({ ...prev, stock: total }));
  };

  //  Toggle images for a specific color variant
  const handleToggleVariantImage = (variantIndex, imagePreviewUrl) => {
    const updated = variants.map((v, idx) => {
      if (idx !== variantIndex) return v;
      const currentImages = Array.isArray(v.images) ? v.images : [];
      const exists = currentImages.includes(imagePreviewUrl);
      const newImages = exists
        ? currentImages.filter((url) => url !== imagePreviewUrl)
        : [...currentImages, imagePreviewUrl];
      return { ...v, images: newImages };
    });
    setVariants(updated);
  };

  // Update a single variant stock
  const handleVariantStockChange = (index, value) => {
    const stockNum = Math.max(0, parseInt(value, 10) || 0);
    const updated = variants.map((v, i) =>
      i === index ? { ...v, stock: stockNum } : v,
    );
    setVariants(updated);

    // Automatically update total stock
    const total = updated.reduce((sum, v) => sum + v.stock, 0);
    setFormData((prev) => ({ ...prev, stock: total }));
  };

  // Helper to recalculate ALL variants' Sale Prices from an Offer %
  const applyOfferToVariantsList = (list, pct) =>
    list.map((v) => {
      if (!v.regularPrice || Number(v.regularPrice) <= 0) return v;
      return {
        ...v,
        salePrice:
          pct > 0 && pct <= 90
            ? Math.round(Number(v.regularPrice) * (1 - pct / 100))
            : null,
      };
    });

  // Update a single variant price
  const handleVariantPriceChange = (index, field, value) => {
    const numVal = value === "" ? null : Math.max(0, Number(value));
    const currentVar = variants[index];
    const currentCatOffer =
      Number(
        categories.find((c) => c._id === formData.category)?.offerPercentage,
      ) || 0;
    const currentProdOffer = Number(formData.offerPercentage) || 0;
    const activeOfferPct = Math.max(currentProdOffer, currentCatOffer);

    if (field === "regularPrice") {
      const currentSale = currentVar?.salePrice ?? null;

      // Auto-calculate Sale Price using the active offer percentage
      if (activeOfferPct > 0 && activeOfferPct <= 90) {
        const nextSale =
          numVal && numVal > 0
            ? Math.round(numVal * (1 - activeOfferPct / 100))
            : null;
        setVariants((prev) =>
          prev.map((v, i) =>
            i === index
              ? { ...v, regularPrice: numVal, salePrice: nextSale }
              : v,
          ),
        );
        return;
      }
      //Update Offer % and variants from manual Sale Price
      if (
        numVal > 0 &&
        currentSale !== null &&
        currentSale > 0 &&
        currentSale < numVal
      ) {
        const calcPct = Math.round(((numVal - currentSale) / numVal) * 100);
        if (calcPct >= 1 && calcPct <= 90) {
          setFormData((prev) => ({
            ...prev,
            offerPercentage: String(calcPct),
          }));
          if (formErrors.offerPercentage) {
            setFormErrors((p) => ({ ...p, offerPercentage: "" }));
          }
          const bestPct = Math.max(calcPct, currentCatOffer);
          setVariants((prev) =>
            prev.map((v, i) => {
              if (i === index) return { ...v, regularPrice: numVal };
              if (!v.regularPrice || Number(v.regularPrice) <= 0) return v;
              return {
                ...v,
                salePrice: Math.round(
                  Number(v.regularPrice) * (1 - bestPct / 100),
                ),
              };
            }),
          );
          return;
        }
      }

      setVariants((prev) =>
        prev.map((v, i) => (i === index ? { ...v, regularPrice: numVal } : v)),
      );
      return;
    }

    // field === 'salePrice'
    const reg = Number(currentVar?.regularPrice) || 0;

    if (numVal === null || numVal === 0 || (reg > 0 && numVal >= reg)) {
      setFormData((prev) => ({ ...prev, offerPercentage: "" }));
      setVariants((prev) =>
        prev.map((v, i) => {
          if (i === index) return { ...v, salePrice: numVal };
          if (!v.regularPrice || Number(v.regularPrice) <= 0) return v;
          return {
            ...v,
            salePrice:
              currentCatOffer > 0
                ? Math.round(
                    Number(v.regularPrice) * (1 - currentCatOffer / 100),
                  )
                : null,
          };
        }),
      );
      return;
    }

    if (reg > 0 && numVal > 0 && numVal < reg) {
      const calcPct = Math.round(((reg - numVal) / reg) * 100);
      if (calcPct >= 1 && calcPct <= 90) {
        setFormData((prev) => ({ ...prev, offerPercentage: String(calcPct) }));
        if (formErrors.offerPercentage) {
          setFormErrors((p) => ({ ...p, offerPercentage: "" }));
        }
        const bestPct = Math.max(calcPct, currentCatOffer);
        setVariants((prev) =>
          prev.map((v, i) => {
            if (i === index) return { ...v, salePrice: numVal };
            if (!v.regularPrice || Number(v.regularPrice) <= 0) return v;
            return {
              ...v,
              salePrice: Math.round(
                Number(v.regularPrice) * (1 - bestPct / 100),
              ),
            };
          }),
        );
        return;
      } else if (calcPct === 0) {
        setFormData((prev) => ({ ...prev, offerPercentage: "" }));
      }
    }

    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, salePrice: numVal } : v)),
    );
  };

  // Update Offer % & auto-calculate variant prices
  const handleProductOfferChange = (rawVal) => {
    setFormData((prev) => ({ ...prev, offerPercentage: rawVal }));
    if (formErrors.offerPercentage) {
      setFormErrors((p) => ({ ...p, offerPercentage: "" }));
    }

    const currentCatOffer =
      Number(
        categories.find((c) => c._id === formData.category)?.offerPercentage,
      ) || 0;

    if (rawVal === "") {
      setVariants((prev) => applyOfferToVariantsList(prev, currentCatOffer));
      return;
    }

    const pct = Number(rawVal);
    if (!isNaN(pct) && pct >= 0 && pct <= 90) {
      const bestPct = Math.max(pct, currentCatOffer);
      setVariants((prev) => applyOfferToVariantsList(prev, bestPct));
    }
  };

  // Update Category & recalculate all variant Sale Prices using the best offer.
  const handleCategoryChange = (newCategoryId) => {
    setFormData((prev) => ({ ...prev, category: newCategoryId }));
    if (formErrors.category) {
      setFormErrors((p) => ({ ...p, category: "" }));
    }

    const newCatOffer =
      Number(
        categories.find((c) => c._id === newCategoryId)?.offerPercentage,
      ) || 0;
    const currentProdOffer = Number(formData.offerPercentage) || 0;
    const bestPct = Math.max(currentProdOffer, newCatOffer);

    setVariants((prev) => applyOfferToVariantsList(prev, bestPct));
  }; // Remove a variant
  const handleRemoveVariant = (index) => {
    const updated = variants.filter((_, i) => i !== index);
    setVariants(updated);
    const total = updated.reduce((sum, v) => sum + v.stock, 0);
    setFormData((prev) => ({ ...prev, stock: total }));
  };

  // 5. Form Validations
  const validateForm = () => {
    const errors = {};
    const cleanName = formData.name.trim();
    const cleanBrand = formData.brand.trim();
    const cleanDesc = formData.description.trim();

    if (!cleanName) {
      errors.name = "Product name is required";
    } else if (cleanName.length < 3) {
      errors.name = "Product name must be at least 3 characters long";
    } else if (!/[a-zA-Z]/.test(cleanName)) {
      errors.name =
        "Product name must contain letters (cannot be only symbols or spaces)";
    }

    if (!formData.brand) {
      errors.brand = "Please select a brand";
    }

    if (!formData.category) {
      errors.category = "Please select a category";
    }

    if (!cleanDesc) {
      errors.description = "Description is required";
    } else if (cleanDesc.length < 10) {
      errors.description = "Description must be at least 10 characters";
    } else if (!/[a-zA-Z]/.test(cleanDesc)) {
      errors.description =
        "Description must contain actual text (cannot be only symbols or spaces)";
    }

    if (variants.length === 0) {
      errors.images =
        "Please add at least one color edition with price and stock";
    } else {
      const invalidPriceVariant = variants.find(
        (v) =>
          !v.regularPrice ||
          isNaN(Number(v.regularPrice)) ||
          Number(v.regularPrice) <= 0,
      );
      if (invalidPriceVariant) {
        errors.images = `Valid regular price is required for "${invalidPriceVariant.color}"`;
      } else {
        const invalidSaleVariant = variants.find((v) => {
          if (
            v.salePrice === "" ||
            v.salePrice === null ||
            v.salePrice === undefined
          )
            return false;
          const sl = Number(v.salePrice);
          const rg = Number(v.regularPrice);
          return isNaN(sl) || sl < 0 || sl >= rg;
        });
        if (invalidSaleVariant) {
          errors.images = `Sale price must be less than regular price for "${invalidSaleVariant.color}"`;
        }
      }
    }

    if (
      formData.offerPercentage !== "" &&
      formData.offerPercentage !== null &&
      formData.offerPercentage !== undefined
    ) {
      const pct = Number(formData.offerPercentage);
      if (isNaN(pct) || pct < 0 || pct > 90) {
        errors.offerPercentage = "Offer percentage must be between 0% and 90%";
      }
    }

    const stockQty = Number(formData.stock);
    if (formData.stock === "" || isNaN(stockQty) || stockQty < 0) {
      errors.stock = "Valid stock quantity is required (0 or greater)";
    } else if (!Number.isInteger(stockQty)) {
      errors.stock = "Stock must be a whole number (no decimals)";
    } else if (stockQty > 100000) {
      errors.stock = "Stock quantity cannot exceed 100,000 units";
    }

    // Specification: Minimum 3 images required
    if (variants.length > 0) {
      const invalidVariant = variants.find(
        (v) => !v.images || v.images.length < 3,
      );
      if (invalidVariant) {
        errors.images = `Each color edition must have at least 3 images ("${invalidVariant.color}" has ${invalidVariant.images?.length || 0})`;
        toast.error(errors.images);
      }
    } else if (croppedImages.length < 3) {
      errors.images = `Minimum 3 images are required (Currently uploaded: ${croppedImages.length})`;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // 6. Submit Form (Upload to S3 -> Save Product)
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    const toastId = toast.loading("Uploading cropped images to AWS S3...");

    try {
      // Step A: Upload Cropped Images to AWS S3
      const uploadData = new FormData();
      croppedImages.forEach((imgObj) => {
        uploadData.append("images", imgObj.file);
      });

      const uploadRes = await api.post(
        "/admin/products/upload-images",
        uploadData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        },
      );

      if (!uploadRes.data.success || !uploadRes.data.images) {
        throw new Error("Image upload to S3 failed");
      }

      const s3ImageUrls = uploadRes.data.images;

      const urlMap = {};
      croppedImages.forEach((imgObj, i) => {
        if (s3ImageUrls[i]) {
          urlMap[imgObj.preview] = s3ImageUrls[i];
        }
      });

      const finalVariants = variants.map((v) => ({
        ...v,
        images: (v.images || []).map(
          (previewUrl) => urlMap[previewUrl] || previewUrl,
        ),
      }));

      // Step B: Save Product with S3 URLs
      toast.loading("Publishing product to catalog...", { id: toastId });

      const primaryVariant =
        finalVariants.find((v) => v.isDefault) || finalVariants[0];
      const productPayload = {
        name: formData.name.trim(),
        brand: formData.brand.trim(),
        category: formData.category,
        description: formData.description.trim(),
        regularPrice: Number(primaryVariant?.regularPrice) || 0,
        salePrice:
          primaryVariant?.salePrice !== "" && primaryVariant?.salePrice != null
            ? Number(primaryVariant.salePrice)
            : null,
        offerPercentage:
          formData.offerPercentage === ""
            ? 0
            : Number(formData.offerPercentage),
        stock: Number(formData.stock),
        variants: finalVariants,
        images: s3ImageUrls,
      };

      const productRes = await api.post("/admin/products", productPayload);

      if (productRes.data.success) {
        toast.success("Product created successfully!", { id: toastId });
        navigate("/admin/products");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to create product",
        {
          id: toastId,
        },
      );
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCategoryObj = categories.find(
    (c) => c._id === formData.category,
  );
  const categoryOfferPct = Number(selectedCategoryObj?.offerPercentage) || 0;
  const productOfferPct = Number(formData.offerPercentage) || 0;
  const effectiveOfferPct = Math.max(productOfferPct, categoryOfferPct);

  return (
    <AdminLayout>
      <div className="p-6 lg:p-10 max-w-6xl mx-auto space-y-8">
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#30463B]/60 pb-6">
          <div>
            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1.5 text-xs text-[#D0C5AF]/70 hover:text-[#FFE9B0] uppercase tracking-wider mb-2 transition-colors"
            >
              <ArrowLeft size={14} /> Back to Products
            </Link>
            <h1 className="text-2xl lg:text-3xl font-heading font-medium tracking-wide text-[#E5E2E1]">
              Add New Product
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Add a new luxury watch to the NUVORA catalog with high-resolution
              cropped images.
            </p>
          </div>
        </div>

        {/* Product Form */}
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Columns: Product Information */}
            <div className="lg:col-span-2 space-y-6">
              <div className="luxury-panel space-y-5">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#FFE9B0] border-b border-[#30463B]/60 pb-3">
                  Basic Details
                </h2>

                {/* Product Name */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="luxury-label-sm !mb-0">
                      Product Name *
                    </label>
                    <span className="text-[10px] font-mono text-[#D0C5AF]/50">
                      {formData.name.length}/50
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={50}
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (formErrors.name)
                        setFormErrors((p) => ({ ...p, name: "" }));
                    }}
                    placeholder="e.g. Submariner Date 41mm"
                    className={`luxury-input-sm ${
                      formErrors.name
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }`}
                  />
                  {formErrors.name && (
                    <p className="text-red-400 text-[11px] mt-1 font-medium">
                      {formErrors.name}
                    </p>
                  )}
                </div>

                {/* Brand & Category Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Brand Dropdown */}
                  <div>
                    <label className="luxury-label-sm mb-1">Brand *</label>
                    <select
                      value={formData.brand}
                      onChange={(e) => {
                        setFormData({ ...formData, brand: e.target.value });
                        if (formErrors.brand)
                          setFormErrors((p) => ({ ...p, brand: "" }));
                      }}
                      className={`luxury-input-sm bg-[#1C1B1B] cursor-pointer ${
                        formErrors.brand
                          ? "border-red-500 focus:border-red-500"
                          : ""
                      }`}
                    >
                      <option value="">Select a Brand</option>
                      {brands.map((b) => (
                        <option key={b._id} value={b.name}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    {formErrors.brand && (
                      <p className="text-red-400 text-[11px] mt-1 font-medium">
                        {formErrors.brand}
                      </p>
                    )}
                  </div>

                  {/* Category */}
                  <div>
                    <label className="luxury-label-sm mb-1">Category *</label>
                    <select
                      value={formData.category}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      className={`luxury-input-sm bg-[#1C1B1B] cursor-pointer ${
                        formErrors.category
                          ? "border-red-500 focus:border-red-500"
                          : ""
                      }`}
                    >
                      <option value="">Select a Category</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
                          {cat.offerPercentage > 0
                            ? ` (${cat.offerPercentage}% OFF)`
                            : ""}
                        </option>
                      ))}
                    </select>
                    {formErrors.category && (
                      <p className="text-red-400 text-[11px] mt-1 font-medium">
                        {formErrors.category}
                      </p>
                    )}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="luxury-label-sm !mb-0">
                      Product Description *
                    </label>
                    <span className="text-[10px] font-mono text-[#D0C5AF]/50">
                      {formData.description.length}/200
                    </span>
                  </div>
                  <textarea
                    rows="3"
                    maxLength={200}
                    value={formData.description}
                    onChange={(e) => {
                      setFormData({ ...formData, description: e.target.value });
                      if (formErrors.description)
                        setFormErrors((p) => ({ ...p, description: "" }));
                    }}
                    placeholder="Detailed specifications, movement, caliber, crystal, water resistance..."
                    className={`luxury-input-sm resize-none ${
                      formErrors.description
                        ? "border-red-500 focus:border-red-500"
                        : ""
                    }`}
                  />
                  {formErrors.description && (
                    <p className="text-red-400 text-[11px] mt-1 font-medium">
                      {formErrors.description}
                    </p>
                  )}
                </div>
              </div>
              {/* Pricing & Inventory Panel */}

              <div className="luxury-panel space-y-5">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#FFE9B0] border-b border-[#30463B]/60 pb-3">
                  Pricing & Inventory
                </h2>

                {/* Product Offer (%) */}
                <div className="bg-[#121C18] border border-[#30463B]/60 rounded-sm p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <label className="luxury-label-sm mb-1">
                        Product Offer (%)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="90"
                        value={formData.offerPercentage}
                        onChange={(e) =>
                          handleProductOfferChange(e.target.value)
                        }
                        placeholder="0 (No product offer)"
                        className={`luxury-input-sm font-mono max-w-xs ${
                          formErrors.offerPercentage
                            ? "border-red-500 focus:border-red-500"
                            : ""
                        }`}
                      />
                      {formErrors.offerPercentage && (
                        <p className="text-red-400 text-[11px] mt-1 font-medium">
                          {formErrors.offerPercentage}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span className="px-2.5 py-1 rounded bg-[#0B1713] border border-[#30463B] text-[#D0C5AF]">
                        Category Offer:{" "}
                        <strong className="text-[#FFE9B0] font-mono">
                          {categoryOfferPct}%
                        </strong>
                      </span>
                      <span className="px-2.5 py-1 rounded bg-[#FFE9B0]/10 border border-[#D4AF37]/40 text-[#FFE9B0] font-semibold">
                        Applied Best Offer:{" "}
                        <span className="font-mono">{effectiveOfferPct}%</span>
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] text-[#D0C5AF]/65">
                    The largest discount between Product Offer (%) and Category
                    Offer (%) is automatically applied on top of Regular Price
                    (unless a lower manual Sale Price is set).
                  </p>
                </div>

                {/* ================= COLOR EDITIONS & VARIANT STOCK ================= */}

                <div className="pt-4 border-t border-[#30463B]/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                        Color Editions & Variant Stock
                      </h3>
                      <p className="text-[11px] text-gray-400">
                        Add dial or metal finishes with individual stock
                        allocations.
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-gray-400 block">
                        Total Stock
                      </span>
                      <span className="text-xs font-bold text-[#FFE9B0]">
                        {formData.stock || 0} Units
                      </span>
                    </div>
                  </div>

                  {/* Quick-add popular luxury presets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider mr-1">
                      Quick Presets:
                    </span>
                    {[
                      { name: "Midnight Black", code: "#141414" },
                      { name: "Steel Silver", code: "#C0C0C0" },
                      { name: "Rose Gold", code: "#B76E79" },
                      { name: "Royal Gold", code: "#D4AF37" },
                      { name: "Emerald Green", code: "#1B4D3E" },
                      { name: "Royal Navy", code: "#1B365D" },
                    ].map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() =>
                          handleAddVariant(preset.name, preset.code, 10)
                        }
                        className="text-[11px] px-2.5 py-1 rounded bg-[#161616] hover:bg-[#202020] text-[#D0C5AF] border border-[#30463B]/60 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/20"
                          style={{ backgroundColor: preset.code }}
                        />
                        <span>+ {preset.name}</span>
                      </button>
                    ))}
                  </div>

                  {/* Custom Color Input Row */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-[#141414] p-3 rounded border border-[#30463B]/50">
                    <input
                      type="color"
                      value={newColorCode}
                      onChange={(e) => setNewColorCode(e.target.value)}
                      className="w-8 h-8 rounded border-0 bg-transparent cursor-pointer shrink-0"
                      title="Select Color Swatch"
                    />
                    <input
                      type="text"
                      placeholder="Color Name (e.g. Anthracite Grey)"
                      value={newColorName}
                      onChange={(e) => setNewColorName(e.target.value)}
                      className="luxury-input-sm !py-1.5 flex-1"
                    />
                    <input
                      type="number"
                      min="0"
                      placeholder="Stock (e.g. 10)"
                      value={newColorStock}
                      onChange={(e) => setNewColorStock(e.target.value)}
                      className="luxury-input-sm !py-1.5 w-24 shrink-0 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddVariant()}
                      className="luxury-btn-accent !py-1.5 !px-3 text-xs shrink-0"
                    >
                      Add Color
                    </button>
                  </div>

                  {/* List of Added Variants */}
                  {variants.length > 0 ? (
                    <div className="space-y-2 pt-2">
                      <label className="text-[11px] uppercase tracking-wider text-gray-400 block">
                        Configured Editions ({variants.length})
                      </label>
                      <div className="grid grid-cols-1 gap-3">
                        {variants.map((v, idx) => {
                          const variantImgs = Array.isArray(v.images)
                            ? v.images
                            : [];
                          return (
                            <div
                              key={v.color}
                              className="p-3.5 rounded bg-[#1A1A1A] border border-[#30463B]/60 space-y-3"
                            >
                              {/* Header: Color Name & Remove Button */}
                              <div className="flex items-center justify-between pb-2 border-b border-[#30463B]/40">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 shadow-sm"
                                    style={{ backgroundColor: v.colorCode }}
                                  />
                                  <span className="text-xs font-semibold text-[#E5E2E1]">
                                    {v.color}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSetDefaultVariant(idx)}
                                    className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                                      v.isDefault
                                        ? "bg-[#FFE9B0] text-[#131313] border-[#FFE9B0] font-bold"
                                        : "bg-transparent text-gray-400 border-[#30463B] hover:text-[#FFE9B0] hover:border-[#FFE9B0]/60"
                                    }`}
                                    title="Set as Default Edition"
                                  >
                                    {v.isDefault ? "★ Default" : "Set Default"}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleRemoveVariant(idx)}
                                    className="text-gray-400 hover:text-red-400 px-1.5 py-0.5 rounded hover:bg-red-950/40 transition-colors text-base leading-none"
                                    title="Remove color"
                                  >
                                    &times;
                                  </button>
                                </div>
                              </div>

                              {/* 3-Column Clean Inputs Grid */}
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                  <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">
                                    Regular Price (₹)
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder={
                                      formData.regularPrice || "Default"
                                    }
                                    value={v.regularPrice ?? ""}
                                    onChange={(e) =>
                                      handleVariantPriceChange(
                                        idx,
                                        "regularPrice",
                                        e.target.value,
                                      )
                                    }
                                    className="w-full px-2.5 py-1.5 bg-[#121212] border border-[#30463B] rounded text-xs font-mono text-[#FFE9B0]"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">
                                    Sale Price (₹)
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder={formData.salePrice || "None"}
                                    value={v.salePrice ?? ""}
                                    onChange={(e) =>
                                      handleVariantPriceChange(
                                        idx,
                                        "salePrice",
                                        e.target.value,
                                      )
                                    }
                                    className="w-full px-2.5 py-1.5 bg-[#121212] border border-[#30463B] rounded text-xs font-mono text-[#FFE9B0]"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1">
                                    Stock Units
                                  </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={v.stock}
                                    onChange={(e) =>
                                      handleVariantStockChange(
                                        idx,
                                        e.target.value,
                                      )
                                    }
                                    className="w-full px-2.5 py-1.5 bg-[#121212] border border-[#30463B] rounded text-xs font-mono text-[#FFE9B0]"
                                  />
                                </div>
                              </div>

                              {effectiveOfferPct > 0 &&
                                Number(v.regularPrice) > 0 && (
                                  <p className="text-[11px] text-emerald-400 font-mono">
                                    Offer Price ({effectiveOfferPct}% OFF): ₹
                                    {Math.round(
                                      Number(v.regularPrice) *
                                        (1 - effectiveOfferPct / 100),
                                    ).toLocaleString("en-IN")}
                                    {v.salePrice &&
                                    Number(v.salePrice) <
                                      Math.round(
                                        Number(v.regularPrice) *
                                          (1 - effectiveOfferPct / 100),
                                      )
                                      ? ` (Manual Sale Price ₹${Number(v.salePrice).toLocaleString("en-IN")} is lower, so it takes priority)`
                                      : ""}
                                  </p>
                                )}

                              {/* Per-Variant Separate Image Uploader */}
                              <div className="pt-2.5 border-t border-[#30463B]/40 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[10px] uppercase tracking-wider text-gray-400 truncate">
                                    Photos ({variantImgs.length})
                                  </span>
                                  <label className="text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-[#FFE9B0]/15 text-[#FFE9B0] border border-[#FFE9B0]/40 hover:bg-[#FFE9B0]/25 cursor-pointer transition-colors whitespace-nowrap shrink-0">
                                    + Upload Photos
                                    <input
                                      type="file"
                                      multiple
                                      accept="image/jpeg,image/png,image/webp"
                                      onChange={(e) => handleFileChange(e, idx)}
                                      className="hidden"
                                    />
                                  </label>
                                </div>

                                {variantImgs.length === 0 ? (
                                  <p className="text-[10px] text-gray-500 italic">
                                    No photos uploaded for {v.color} yet.
                                  </p>
                                ) : (
                                  <div className="flex flex-wrap gap-2">
                                    {variantImgs.map((imgUrl, pIdx) => (
                                      <div
                                        key={pIdx}
                                        className="relative w-14 h-14 rounded border border-[#FFE9B0]/50 overflow-hidden group bg-black"
                                      >
                                        <img
                                          src={imgUrl}
                                          alt={`${v.color} ${pIdx + 1}`}
                                          className="w-full h-full object-cover"
                                        />
                                        {pIdx === 0 ? (
                                          <span className="absolute bottom-0 left-0 right-0 bg-[#FFE9B0] text-[#131313] text-[8px] font-bold uppercase text-center py-0.5">
                                            Thumb
                                          </span>
                                        ) : (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleSetVariantThumbnail(
                                                idx,
                                                imgUrl,
                                              )
                                            }
                                            className="absolute bottom-0 left-0 right-0 bg-black/80 hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#131313] text-[8px] font-semibold uppercase text-center py-0.5 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                                            title="Set as Thumbnail"
                                          >
                                            Set Thumb
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRemoveVariantImage(
                                              idx,
                                              imgUrl,
                                            )
                                          }
                                          className="absolute top-0.5 right-0.5 bg-red-600/90 hover:bg-red-600 text-white w-4 h-4 rounded-full text-[10px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                          title="Remove photo"
                                        >
                                          &times;
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Default Simple Stock input if no variants added */
                    <div className="pt-2">
                      <label className="luxury-label-sm mb-1">
                        General Stock Quantity (If no color variants)
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={formData.stock}
                        onChange={(e) => {
                          setFormData({ ...formData, stock: e.target.value });
                          if (formErrors.stock)
                            setFormErrors((p) => ({ ...p, stock: "" }));
                        }}
                        placeholder="e.g. 10"
                        className={`luxury-input-sm font-mono max-w-xs ${
                          formErrors.stock
                            ? "border-red-500 focus:border-red-500"
                            : ""
                        }`}
                      />
                      {formErrors.stock && (
                        <p className="text-red-400 text-[11px] mt-1 font-medium">
                          {formErrors.stock}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/*Right Column: Upload & Crop Multiple Images (Min. 3) */}
            <div className="space-y-6">
              <div className="luxury-panel space-y-4">
                <div className="flex items-center justify-between border-b border-[#30463B]/60 pb-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-[#FFE9B0]">
                    Product Images *
                  </h2>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      croppedImages.length >= 3
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                        : "bg-amber-500/15 text-amber-400 border-amber-500/30"
                    }`}
                  >
                    {croppedImages.length} / 3 Min
                  </span>
                </div>

                <p className="text-[11px] text-[#D0C5AF]/70 leading-relaxed">
                  Upload at least 3 high-resolution images. Each image will be
                  cropped to a clean 1:1 square ratio before upload.
                </p>

                {/*Show Upload Dropzone Only When No Color Variants Exist.*/}
                {variants.length === 0 ? (
                  <label className="border-2 border-dashed border-[#30463B] hover:border-[#FFE9B0]/60 bg-[#1C1B1B]/60 rounded-sm p-6 flex flex-col items-center justify-center cursor-pointer transition-all group text-center">
                    <div className="w-12 h-12 rounded-full bg-[#FFE9B0]/10 flex items-center justify-center text-[#FFE9B0] group-hover:scale-110 transition-transform mb-3">
                      <Upload size={20} />
                    </div>
                    <span className="text-xs font-semibold text-[#E5E2E1] uppercase tracking-wider group-hover:text-[#FFE9B0]">
                      Choose Images to Crop
                    </span>
                    <span className="text-[10px] text-[#D0C5AF]/50 mt-1">
                      Supports JPG, PNG, WEBP (Multiple files)
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => handleFileChange(e, "general")}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="p-3.5 rounded bg-[#121212] border border-[#30463B]/50 text-xs text-[#D0C5AF]/80">
                    Upload photos directly inside each{" "}
                    <span className="text-[#FFE9B0] font-medium">
                      Color Edition
                    </span>{" "}
                    on the left. All uploaded photos will appear below.
                  </div>
                )}

                {formErrors.images && (
                  <p className="text-red-400 text-[11px] font-medium flex items-center gap-1.5">
                    <AlertTriangle size={14} /> {formErrors.images}
                  </p>
                )}

                {/* Cropped Images Preview Grid */}
                {croppedImages.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <div className="text-[11px] uppercase tracking-wider text-[#D0C5AF]/70 font-medium">
                      Cropped Images Preview ({croppedImages.length}):
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {croppedImages.map((img, index) => (
                        <div
                          key={index}
                          className="relative aspect-square rounded-sm border border-[#30463B] overflow-hidden group bg-black"
                        >
                          <img
                            src={img.preview}
                            alt={`Preview ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                          {index === 0 && (
                            <span className="absolute bottom-1 left-1 bg-[#161616]/90 border border-[#FFE9B0]/40 text-[#FFE9B0] text-[9px] px-1.5 py-0.5 rounded-sm font-semibold uppercase tracking-wider">
                              Primary
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(index)}
                            className="absolute top-1 right-1 bg-red-600/90 hover:bg-red-600 text-white p-1 rounded-sm shadow-md transition-colors"
                            title="Remove image"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4">
                <Link to="/admin/products" className="luxury-btn-outline">
                  Cancel
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="luxury-btn-gold"
                >
                  {submitting ? "Publishing..." : "Publish Watch"}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* --- LUXURY IMAGE CROPPER MODAL (react-easy-crop) --- */}
      {cropModalOpen && currentCropImageSrc && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-lg">
            <div className="flex items-center justify-between pb-3 border-b border-[#30463B]/60 mb-4">
              <div>
                <h3 className="luxury-modal-title !mb-0 text-base">
                  Crop Watch Image (1:1 Ratio)
                </h3>
                <p className="text-[11px] text-[#D0C5AF]/60 mt-0.5">
                  File {currentFileIndex + 1} of {queueFiles.length}:{" "}
                  <span className="text-[#FFE9B0]">
                    {queueFiles[currentFileIndex]?.name || ""}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCancelCrop}
                className="text-[#D0C5AF]/60 hover:text-[#FFE9B0]"
              >
                <X size={18} />
              </button>
            </div>

            {/* Cropper Container */}
            <div className="relative w-full h-80 bg-black rounded-sm overflow-hidden border border-[#30463B]">
              <Cropper
                image={currentCropImageSrc}
                crop={crop}
                zoom={zoom}
                aspect={1}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>

            {/* Zoom Slider & Actions */}
            <div className="mt-4 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#D0C5AF]/80 uppercase tracking-wider font-mono">
                  Zoom:
                </span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full accent-[#FFE9B0] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#30463B]/60">
                <button
                  type="button"
                  onClick={handleCancelCrop}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleApplyCrop}
                  className="luxury-btn-gold"
                >
                  <CheckCircle2 size={16} /> Crop & Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AddProduct;
