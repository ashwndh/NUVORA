import { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Upload,
  X,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import Cropper from 'react-easy-crop';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import AdminLayout from './AdminLayout';
import getCroppedImg from '../../utils/cropImage';

const EditProduct = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [brands, setBrands] = useState([]);

    // Color Variants State
  const [variants, setVariants] = useState([]);
  const [newColorName, setNewColorName] = useState('');
  const [newColorCode, setNewColorCode] = useState('#D4AF37');
  const [newColorStock, setNewColorStock] = useState('');
  
  // Form Fields State
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    category: '',
    description: '',
    regularPrice: '',
    salePrice: '',
    stock: '',
  });

  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Existing S3 Image URLs
  const [existingImages, setExistingImages] = useState([]);

  // Newly Selected & Cropped Images (Stores File objects)
  const [newCroppedImages, setNewCroppedImages] = useState([]);

  // Cropper Modal States
  const [currentFileIndex, setCurrentFileIndex] = useState(0);
  const [queueFiles, setQueueFiles] = useState([]);
  const [activeCropTarget, setActiveCropTarget] = useState('general');
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [currentCropImageSrc, setCurrentCropImageSrc] = useState(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

  // 1. Fetch Categories and Product Data on Mount
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [catRes, prodRes,brandRes] = await Promise.all([
          api.get('/admin/categories?limit=100'),
          api.get(`/admin/products/${id}`),
          api.get('/admin/brands?limit=100'),
        ]);

        if (catRes.data.success) {
          setCategories(catRes.data.categories);
        }

            if (brandRes.data.success) {
          setBrands(brandRes.data.brands.filter((b) => !b.isDeleted || b.name === prodRes.data.product?.brand));
        }

        if (prodRes.data.success) {
          const prod = prodRes.data.product;
          setFormData({
            name: prod.name || '',
            brand: prod.brand || '',
            category: prod.category?._id || prod.category || '',
            description: prod.description || '',
            regularPrice: prod.regularPrice || '',
            salePrice: prod.salePrice || '',
            stock: prod.stock !== undefined ? prod.stock : '',
          });
                    const validImages = prod.images || [];
          setExistingImages(validImages);

          // Clean variants so they only contain active images that currently exist in the product
          const cleanedVariants = (prod.variants || []).map((v) => ({
            ...v,
            images: (v.images || []).filter((imgUrl) => validImages.includes(imgUrl)),
          }));
          setVariants(cleanedVariants);
        }
      } catch (err) {
        toast.error('Failed to load product details');
        navigate('/admin/products');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, navigate]);

  // 2. Handle New File Selection (Triggers Image Cropper Queue)
    const handleFileChange = (e, target = 'general') => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validImages = files.filter((f) => f.type.startsWith('image/'));
    if (validImages.length === 0) {
      toast.error('Please select valid image files (JPG, PNG, WEBP)');
      return;
    }

    setActiveCropTarget(target);
    setQueueFiles(validImages);
    setCurrentFileIndex(0);
    loadNextImageForCrop(validImages[0]);
    e.target.value = '';
  };

  const loadNextImageForCrop = (file) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCurrentCropImageSrc(url);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCropModalOpen(true);
  };

  const onCropComplete = (_, croppedAreaPixels) => {
    setCroppedAreaPixels(croppedAreaPixels);
  };

  // 3. Confirm Crop & Add to New Cropped Images List
  const handleApplyCrop = async () => {
    try {
      const currentFile = queueFiles[currentFileIndex];
      const croppedFile = await getCroppedImg(
        currentCropImageSrc,
        croppedAreaPixels,
        currentFile.name || `product-${Date.now()}.jpeg`,
        800
      );

      const previewUrl = URL.createObjectURL(croppedFile);
      setNewCroppedImages((prev) => [
        ...prev,
        { file: croppedFile, preview: previewUrl, name: croppedFile.name },
      ]);

            // If uploaded from inside a specific variant, attach directly to that variant
      if (typeof activeCropTarget === 'number') {
        setVariants((prev) =>
          prev.map((v, i) =>
            i === activeCropTarget
              ? { ...v, images: [...(v.images || []), previewUrl] }
              : v
          )
        );
      }

      const nextIndex = currentFileIndex + 1;
      if (nextIndex < queueFiles.length) {
        setCurrentFileIndex(nextIndex);
        loadNextImageForCrop(queueFiles[nextIndex]);
      } else {
        setCropModalOpen(false);
        setCurrentCropImageSrc(null);
        setQueueFiles([]);
        if (formErrors.images) {
          setFormErrors((prev) => ({ ...prev, images: '' }));
        }
      }
    } catch (err) {
      toast.error('Failed to crop image');
    }
  };

  const handleCancelCrop = () => {
    setCropModalOpen(false);
    setCurrentCropImageSrc(null);
    setQueueFiles([]);
  };

  // 4. Remove an Image & sync with variants
  const handleRemoveExistingImage = (idxToRemove) => {
    const removedUrl = existingImages[idxToRemove];
    setExistingImages((prev) => prev.filter((_, idx) => idx !== idxToRemove));

    // Also remove this image from any variant that had it selected
    if (removedUrl) {
      setVariants((prev) =>
        prev.map((v) => ({
          ...v,
          images: (v.images || []).filter((url) => url !== removedUrl),
        }))
      );
    }
  };

    const handleRemoveNewImage = (idxToRemove) => {
    const removedPreview = newCroppedImages[idxToRemove]?.preview;
    setNewCroppedImages((prev) => prev.filter((_, idx) => idx !== idxToRemove));

    if (removedPreview) {
      setVariants((prev) =>
        prev.map((v) => ({
          ...v,
          images: (v.images || []).filter((url) => url !== removedPreview),
        }))
      );
    }
  };

    const handleRemoveVariantImage = (variantIdx, imgUrl) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === variantIdx
          ? { ...v, images: (v.images || []).filter((url) => url !== imgUrl) }
          : v
      )
    );
    setExistingImages((prev) => prev.filter((url) => url !== imgUrl));
    setNewCroppedImages((prev) => prev.filter((img) => img.preview !== imgUrl));
  };

    // Set a variant as the Default Variant
  const handleSetDefaultVariant = (targetIdx) => {
    setVariants((prev) =>
      prev.map((v, i) => ({ ...v, isDefault: i === targetIdx }))
    );
  };

  // Move chosen image to index 0 so it becomes the variant's Thumbnail
  const handleSetVariantThumbnail = (variantIdx, imgUrl) => {
    setVariants((prev) =>
      prev.map((v, i) => {
        if (i !== variantIdx) return v;
        const others = (v.images || []).filter((url) => url !== imgUrl);
        return { ...v, images: [imgUrl, ...others] };
      })
    );
  };

  // Total images count
  const totalImagesCount = existingImages.length + newCroppedImages.length;

    // Combine both existing S3 photos and newly added cropped photos
  const allProductPhotos = [
    ...existingImages.map((url) => ({ id: url, url })),
    ...newCroppedImages.map((item) => ({ id: item.preview, url: item.preview, isNew: true })),
  ];

    // Add a new color variant
  const handleAddVariant = (colorName = newColorName, colorCode = newColorCode, initialStock = newColorStock) => {
    const cleanName = (colorName || '').trim();
    if (!cleanName) {
      toast.error('Color name is required');
      return;
    }
    if (variants.some((v) => v.color.toLowerCase() === cleanName.toLowerCase())) {
      toast.error(`Color "${cleanName}" already added`);
      return;
    }

    const stockNum = Math.max(0, parseInt(initialStock, 10) || 0);
    const updated = [...variants, { color: cleanName, colorCode, stock: stockNum }];
    setVariants(updated);
    setNewColorName('');
    setNewColorStock('');

    // Automatically update total stock
    const total = updated.reduce((sum, v) => sum + v.stock, 0);
    setFormData((prev) => ({ ...prev, stock: total }));
  };

   // Toggle an image for a specific color variant
  const handleToggleVariantImage = (variantIndex, imageUrl) => {
    const updated = variants.map((v, idx) => {
      if (idx !== variantIndex) return v;
      const currentImages = Array.isArray(v.images) ? v.images : [];
      const exists = currentImages.includes(imageUrl);
      const newImages = exists
        ? currentImages.filter((url) => url !== imageUrl)
        : [...currentImages, imageUrl];
      return { ...v, images: newImages };
    });
    setVariants(updated);
  };

    // Update a single variant image
  const handleVariantImageChange = (index, imageUrl) => {
    const updated = variants.map((v, i) => (i === index ? { ...v, image: imageUrl || null } : v));
    setVariants(updated);
  };

  // Remove a variant
  const handleRemoveVariant = (index) => {
    const updated = variants.filter((_, i) => i !== index);
    setVariants(updated);
    const total = updated.reduce((sum, v) => sum + v.stock, 0);
    setFormData((prev) => ({ ...prev, stock: total }));
  };

  // 5. Validations
  const validateForm = () => {
    const errors = {};
    const cleanName = formData.name.trim();
    const cleanDesc = formData.description.trim();

    // 1. Product Name Validation
    if (!cleanName) {
      errors.name = 'Product name is required';
    } else if (cleanName.length < 3) {
      errors.name = 'Product name must be at least 3 characters long';
    } else if (!/[a-zA-Z]/.test(cleanName)) {
      errors.name = 'Product name must contain letters (cannot be only symbols or spaces)';
    }

    // 2. Brand Dropdown Validation
    if (!formData.brand) {
      errors.brand = 'Please select a brand';
    }

    // 3. Category Dropdown Validation
    if (!formData.category) {
      errors.category = 'Please select a category';
    }

    // 4. Description Validation
    if (!cleanDesc) {
      errors.description = 'Description is required';
    } else if (cleanDesc.length < 10) {
      errors.description = 'Description must be at least 10 characters';
    } else if (!/[a-zA-Z]/.test(cleanDesc)) {
      errors.description = 'Description must contain actual text (cannot be only symbols or spaces)';
    }

    const regPrice = Number(formData.regularPrice);
    if (!formData.regularPrice || isNaN(regPrice) || regPrice <= 0) {
      errors.regularPrice = 'Valid regular price is required';
    }

    if (formData.salePrice !== '') {
      const slPrice = Number(formData.salePrice);
      if (isNaN(slPrice) || slPrice < 0) {
        errors.salePrice = 'Sale price cannot be negative';
      } else if (slPrice >= regPrice) {
        errors.salePrice = 'Sale price must be strictly less than regular price';
      }
    }

       const stockQty = Number(formData.stock);
    if (formData.stock === '' || isNaN(stockQty) || stockQty < 0) {
      errors.stock = 'Valid stock quantity is required (0 or greater)';
    } else if (!Number.isInteger(stockQty)) {
      errors.stock = 'Stock must be a whole number (no decimals)';
    } else if (stockQty > 100000) {
      errors.stock = 'Stock quantity cannot exceed 100,000 units';
    }

     // Minimum 3 images required (per variant if variants exist)
    if (variants.length > 0) {
      const invalidVariant = variants.find((v) => !v.images || v.images.length < 3);
      if (invalidVariant) {
        errors.images = `Each color edition must have at least 3 images ("${invalidVariant.color}" has ${invalidVariant.images?.length || 0})`;
        toast.error(errors.images);
      }
    } else if (totalImagesCount < 3) {
      errors.images = `Minimum 3 images are required (Currently uploaded: ${totalImagesCount})`;
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

    // 6. Submit Updates
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      return;
    }

    setSubmitting(true);
    const toastId = toast.loading('Updating watch details...');

    try {
      let finalImages = [...existingImages];
      let urlMap = {};

      // If new images were added, upload them to AWS S3 first
      if (newCroppedImages.length > 0) {
        toast.loading('Uploading new images to AWS S3...', { id: toastId });
        const uploadData = new FormData();
        newCroppedImages.forEach((imgObj) => {
          uploadData.append('images', imgObj.file);
        });

        const uploadRes = await api.post('/admin/products/upload-images', uploadData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });

        if (uploadRes.data.success && uploadRes.data.images) {
          const uploadedUrls = uploadRes.data.images;
          newCroppedImages.forEach((imgObj, i) => {
            if (uploadedUrls[i]) {
              urlMap[imgObj.preview] = uploadedUrls[i];
            }
          });
          finalImages = [...finalImages, ...uploadedUrls];
        }
      }

      toast.loading('Saving changes...', { id: toastId });

      // Map any newly cropped local preview URLs to their permanent S3 URLs in variants
      const finalVariants = variants.map((v) => ({
        ...v,
        images: (v.images || []).map((imgUrl) => urlMap[imgUrl] || imgUrl),
      }));

      const updatePayload = {
        name: formData.name.trim(),
        brand: formData.brand.trim(),
        category: formData.category,
        description: formData.description.trim(),
        regularPrice: Number(formData.regularPrice),
        salePrice: formData.salePrice !== '' ? Number(formData.salePrice) : null,
        stock: Number(formData.stock),
        variants: finalVariants,
        images: finalImages,
      };

      const res = await api.put(`/admin/products/${id}`, updatePayload);

      if (res.data.success) {
        toast.success('Product updated successfully!', { id: toastId });
        navigate('/admin/products');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Failed to update product', {
        id: toastId,
      });
    } finally {
      setSubmitting(false);
    }
  };
  
  if (loading) {
    return (
      <AdminLayout>
        <div className="p-12 text-center text-[#D0C5AF]/60">Loading product details...</div>
      </AdminLayout>
    );
  }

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
              Edit Product
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Update watch specifications, pricing, stock, and high-resolution images.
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
                    <label className="luxury-label-sm !mb-0">Product Name *</label>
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
                      if (formErrors.name) setFormErrors((p) => ({ ...p, name: '' }));
                    }}
                    className={`luxury-input-sm ${
                      formErrors.name ? 'border-red-500 focus:border-red-500' : ''
                    }`}
                  />
                  {formErrors.name && (
                    <p className="text-red-400 text-[11px] mt-1 font-medium">{formErrors.name}</p>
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
                        if (formErrors.brand) setFormErrors((p) => ({ ...p, brand: '' }));
                      }}
                      className={`luxury-input-sm bg-[#1C1B1B] cursor-pointer ${
                        formErrors.brand ? 'border-red-500 focus:border-red-500' : ''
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
                      onChange={(e) => {
                        setFormData({ ...formData, category: e.target.value });
                        if (formErrors.category) setFormErrors((p) => ({ ...p, category: '' }));
                      }}
                      className={`luxury-input-sm bg-[#1C1B1B] cursor-pointer ${
                        formErrors.category ? 'border-red-500 focus:border-red-500' : ''
                      }`}
                    >
                      <option value="">Select a Category</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {cat.name}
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
                    <label className="luxury-label-sm !mb-0">Product Description *</label>
                    <span className="text-[10px] font-mono text-[#D0C5AF]/50">
                      {formData.description.length}/200
                    </span>
                  </div>
                  <textarea
                    rows="4"
                    maxLength={200}
                    value={formData.description}
                    onChange={(e) => {
                      setFormData({ ...formData, description: e.target.value });
                      if (formErrors.description)
                        setFormErrors((p) => ({ ...p, description: '' }));
                    }}
                    className={`luxury-input-sm resize-none ${
                      formErrors.description ? 'border-red-500 focus:border-red-500' : ''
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Regular Price */}
                  <div>
                    <label className="luxury-label-sm mb-1">Regular Price (₹) *</label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={formData.regularPrice}
                      onChange={(e) => {
                        setFormData({ ...formData, regularPrice: e.target.value });
                        if (formErrors.regularPrice)
                          setFormErrors((p) => ({ ...p, regularPrice: '' }));
                      }}
                      className={`luxury-input-sm font-mono ${
                        formErrors.regularPrice ? 'border-red-500 focus:border-red-500' : ''
                      }`}
                    />
                    {formErrors.regularPrice && (
                      <p className="text-red-400 text-[11px] mt-1 font-medium">
                        {formErrors.regularPrice}
                      </p>
                    )}
                  </div>

                  {/* Sale Price */}
                  <div>
                    <label className="luxury-label-sm mb-1">Sale Price (₹) (Optional)</label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={formData.salePrice}
                      onChange={(e) => {
                        setFormData({ ...formData, salePrice: e.target.value });
                        if (formErrors.salePrice) setFormErrors((p) => ({ ...p, salePrice: '' }));
                      }}
                      className={`luxury-input-sm font-mono ${
                        formErrors.salePrice ? 'border-red-500 focus:border-red-500' : ''
                      }`}
                    />
                    {formErrors.salePrice && (
                      <p className="text-red-400 text-[11px] mt-1 font-medium">
                        {formErrors.salePrice}
                      </p>
                    )}
                  </div>
                </div>

                {/* ================= COLOR EDITIONS & VARIANT STOCK ================= */}
                <div className="pt-4 border-t border-[#30463B]/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                        Color Editions & Variant Stock
                      </h3>
                      <p className="text-[11px] text-gray-400">
                        Manage dial or metal finishes with individual stock allocations.
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-gray-400 block">Total Stock</span>
                      <span className="text-xs font-bold text-[#FFE9B0]">{formData.stock || 0} Units</span>
                    </div>
                  </div>

                  {/* Quick-add popular luxury presets */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] text-gray-400 uppercase tracking-wider mr-1">Quick Presets:</span>
                    {[
                      { name: 'Midnight Black', code: '#141414' },
                      { name: 'Steel Silver', code: '#C0C0C0' },
                      { name: 'Rose Gold', code: '#B76E79' },
                      { name: 'Royal Gold', code: '#D4AF37' },
                      { name: 'Emerald Green', code: '#1B4D3E' },
                      { name: 'Royal Navy', code: '#1B365D' },
                    ].map((preset) => (
                      <button
                        key={preset.name}
                        type="button"
                        onClick={() => handleAddVariant(preset.name, preset.code, 10)}
                        className="text-[11px] px-2.5 py-1 rounded bg-[#161616] hover:bg-[#202020] text-[#D0C5AF] border border-[#30463B]/60 flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span className="w-2.5 h-2.5 rounded-full border border-white/20" style={{ backgroundColor: preset.code }} />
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
                    <div className="space-y-3 pt-2">
                      <label className="text-[11px] uppercase tracking-wider text-gray-400 block">
                        Configured Editions ({variants.length})
                      </label>
                      <div className="grid grid-cols-1 gap-3">                        {variants.map((v, idx) => {
                          const variantImgs = Array.isArray(v.images) ? v.images : [];
                          return (
                            <div
                              key={idx}
                              className="bg-[#121212] p-3 rounded border border-[#30463B]/60 space-y-2.5"
                            >
                                 {/* Header: Color Name & Remove Button */}
                              <div className="flex items-center justify-between pb-2 border-b border-[#30463B]/40">
                                <div className="flex items-center gap-2">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                                    style={{ backgroundColor: v.colorCode || '#D4AF37' }}
                                  />
                                  <span className="text-xs font-semibold text-white tracking-wide">
                                    {v.color}
                                  </span>
                                </div>
                                                             <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleSetDefaultVariant(idx)}
                                    className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                                      v.isDefault
                                        ? 'bg-[#FFE9B0] text-[#131313] border-[#FFE9B0] font-bold'
                                        : 'bg-transparent text-gray-400 border-[#30463B] hover:text-[#FFE9B0] hover:border-[#FFE9B0]/60'
                                    }`}
                                    title="Set as Default Edition"
                                  >
                                    {v.isDefault ? '★ Default' : 'Set Default'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveVariant(idx)}
                                    className="text-gray-500 hover:text-red-400 transition-colors p-1 rounded hover:bg-red-950/40"
                                    title="Remove Variant"
                                  >
                                    <X size={14} />
                                  </button>
                                </div>
                              </div>

                              {/* 2x2 Clean Inputs Grid */}
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">                                <div>
                                  <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1 whitespace-nowrap">
                                  Regular (₹)
</label>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder={formData.regularPrice || 'Default'}
                                    value={v.regularPrice ?? ''}
                                    onChange={(e) => {
                                      const val = e.target.value === '' ? null : Math.max(0, Number(e.target.value));
                                      const updated = variants.map((item, i) =>
                                        i === idx ? { ...item, regularPrice: val } : item
                                      );
                                      setVariants(updated);
                                    }}
                                    className="luxury-input-sm !py-1.5 w-full font-mono text-xs"
                                  />
                                </div>

                                <div>
                                <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1 whitespace-nowrap">
                                Sale (₹)
                                </label>
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder={formData.salePrice || 'None'}
                                    value={v.salePrice ?? ''}
                                    onChange={(e) => {
                                      const val = e.target.value === '' ? null : Math.max(0, Number(e.target.value));
                                      const updated = variants.map((item, i) =>
                                        i === idx ? { ...item, salePrice: val } : item
                                      );
                                      setVariants(updated);
                                    }}
                                    className="luxury-input-sm !py-1.5 w-full font-mono text-xs"
                                  />
                                </div>

 

                                <div>
                                <label className="text-[10px] text-gray-400 uppercase tracking-wider block mb-1 whitespace-nowrap">
                                  Stock
                                </label>
                                  <input
                                    type="number"
                                    min="0"
                                    value={v.stock}
                                    onChange={(e) => {
                                      const rawVal = e.target.value;
                                      const val = rawVal === '' ? '' : Math.max(0, parseInt(rawVal, 10) || 0);
                                      const updated = variants.map((item, i) =>
                                        i === idx ? { ...item, stock: val } : item
                                      );
                                      setVariants(updated);
                                      const total = updated.reduce((sum, item) => sum + (Number(item.stock) || 0), 0);
                                      setFormData((prev) => ({ ...prev, stock: total }));
                                    }}
                                    className="luxury-input-sm !py-1.5 w-full font-mono text-xs"
                                  />
                                </div>
                              </div>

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
                                            onClick={() => handleSetVariantThumbnail(idx, imgUrl)}
                                            className="absolute bottom-0 left-0 right-0 bg-black/80 hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#131313] text-[8px] font-semibold uppercase text-center py-0.5 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                                            title="Set as Thumbnail"
                                          >
                                            Set Thumb
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => handleRemoveVariantImage(idx, imgUrl)}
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
                      <label className="luxury-label-sm mb-1">General Stock Quantity (If no color variants)</label>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={formData.stock}
                        onChange={(e) => {
                          setFormData({ ...formData, stock: e.target.value });
                          if (formErrors.stock) setFormErrors((p) => ({ ...p, stock: '' }));
                        }}
                        className={`luxury-input-sm font-mono max-w-xs ${
                          formErrors.stock ? 'border-red-500 focus:border-red-500' : ''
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

            {/* Right Column: Images */}
            <div className="space-y-6">
              <div className="luxury-panel space-y-4">
                <div className="flex items-center justify-between border-b border-[#30463B]/60 pb-3">
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-[#FFE9B0]">
                    Product Images *
                  </h2>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      totalImagesCount >= 3
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                    }`}
                  >
                    {totalImagesCount} / 3 Min
                  </span>
                </div>

                <p className="text-[11px] text-[#D0C5AF]/70 leading-relaxed">
                  Product must maintain at least 3 images. You can add new cropped photos or remove
                  existing ones.
                </p>

                {/* Upload Trigger (Only shown if no color variants added) */}
                {variants.length === 0 ? (
                  <label className="border-2 border-dashed border-[#30463B] hover:border-[#FFE9B0]/60 bg-[#1C1B1B]/60 rounded-sm p-5 flex flex-col items-center justify-center cursor-pointer transition-all group text-center">
                    <div className="w-10 h-10 rounded-full bg-[#FFE9B0]/10 flex items-center justify-center text-[#FFE9B0] group-hover:scale-110 transition-transform mb-2">
                      <Upload size={18} />
                    </div>
                    <span className="text-xs font-semibold text-[#E5E2E1] uppercase tracking-wider group-hover:text-[#FFE9B0]">
                      Add More Images
                    </span>
                    <input
                      type="file"
                      multiple
                      accept="image/*"
                      onChange={(e) => handleFileChange(e, 'general')}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <div className="p-3.5 rounded bg-[#121212] border border-[#30463B]/50 text-xs text-[#D0C5AF]/80">
                    Upload photos directly inside each <span className="text-[#FFE9B0] font-medium">Color Edition</span> on the left. All uploaded photos will appear below.
                  </div>
                )}

                {formErrors.images && (
                  <p className="text-red-400 text-[11px] font-medium flex items-center gap-1.5">
                    <AlertTriangle size={14} /> {formErrors.images}
                  </p>
                )}

                {/* Combined Images Preview Grid */}
                <div className="space-y-2 pt-2">
                  <div className="text-[11px] uppercase tracking-wider text-[#D0C5AF]/70 font-medium">
                    Current Images ({totalImagesCount}):
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {/* Existing Images */}
                    {existingImages.map((url, index) => (
                      <div
                        key={`existing-${index}`}
                        className="relative aspect-square rounded-sm border border-[#30463B] overflow-hidden group bg-black"
                      >
                        <img
                          src={url}
                          alt={`Existing ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {index === 0 && (
                          <span className="absolute bottom-1 left-1 bg-[#161616]/90 border border-[#FFE9B0]/40 text-[#FFE9B0] text-[9px] px-1.5 py-0.5 rounded-sm font-semibold uppercase tracking-wider">
                            Primary
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveExistingImage(index)}
                          className="absolute top-1 right-1 bg-red-600/90 hover:bg-red-600 text-white p-1 rounded-sm shadow-md transition-colors"
                          title="Remove image"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}

                    {/* New Cropped Images */}
                    {newCroppedImages.map((img, index) => (
                      <div
                        key={`new-${index}`}
                        className="relative aspect-square rounded-sm border border-[#FFE9B0]/40 overflow-hidden group bg-black"
                      >
                        <img
                          src={img.preview}
                          alt={`New ${index + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 bg-emerald-500/90 text-white text-[9px] px-1.5 py-0.5 rounded-sm font-semibold uppercase tracking-wider">
                          New
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveNewImage(index)}
                          className="absolute top-1 right-1 bg-red-600/90 hover:bg-red-600 text-white p-1 rounded-sm shadow-md transition-colors"
                          title="Remove image"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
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
                  {submitting ? 'Updating...' : 'Update Watch'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* --- CROPPER MODAL (react-easy-crop) --- */}
      {cropModalOpen && currentCropImageSrc && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-lg">
            <div className="flex items-center justify-between pb-3 border-b border-[#30463B]/60 mb-4">
              <div>
                <h3 className="luxury-modal-title !mb-0 text-base">
                  Crop Watch Image (1:1 Ratio)
                </h3>
                <p className="text-[11px] text-[#D0C5AF]/60 mt-0.5">
                  File {currentFileIndex + 1} of {queueFiles.length}:{' '}
                  <span className="text-[#FFE9B0]">
                    {queueFiles[currentFileIndex]?.name || ''}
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

export default EditProduct;