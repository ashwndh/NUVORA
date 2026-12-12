import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { Star, ArrowLeft, CheckCircle, X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";

const WriteReview = () => {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("orderId");
  const variantColor = searchParams.get("color") || "";
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [existingReview, setExistingReview] = useState(null);
  const [selectedImages, setSelectedImages] = useState([]); // new File objects
  const [imagePreviews, setImagePreviews] = useState([]); // previews for new files
  const [existingImages, setExistingImages] = useState([]); // already saved S3 URLs
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, checkRes] = await Promise.all([
          api.get(`/products/${productId}`),
          api.get(
            `/reviews/check?productId=${productId}&orderId=${orderId}&variantColor=${encodeURIComponent(variantColor)}`,
          ),
        ]);
        if (prodRes.data.success) setProduct(prodRes.data.product);
        if (checkRes.data.reviewed) {
          setExistingReview(checkRes.data.review);
          setRating(checkRes.data.review.rating);
          setTitle(checkRes.data.review.title || "");
          setComment(checkRes.data.review.comment || "");
          setExistingImages(checkRes.data.review.images || []);
        }
      } catch {
        toast.error("Failed to load product");
        navigate("/orders");
      }
    };
    if (productId && orderId) fetchData();
  }, [productId, orderId, variantColor]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) return toast.error("Please select a star rating");
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append("productId", productId);
      formData.append("orderId", orderId);
      formData.append(
        "variantColor",
        variantColor || product?.variants?.[0]?.color || "",
      );
      formData.append("rating", rating);
      formData.append("title", title);
      formData.append("comment", comment);
      selectedImages.forEach((img) => formData.append("reviewImages", img));
      existingImages.forEach((url) => formData.append("existingImages", url));
      await api.post("/reviews", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(existingReview ? "Review updated!" : "Review submitted!");
      navigate(`/orders/${orderId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit review");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1713] px-4 py-10">
      <div className="max-w-xl mx-auto space-y-6">
        {/* Back */}
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-xs text-[#D0C5AF]/60 hover:text-[#FFE9B0] uppercase tracking-wider cursor-pointer"
        >
          <ArrowLeft size={14} /> Back
        </button>

        {/* Header */}
        <div className="border-b border-[#30463B]/60 pb-4">
          <p className="text-[11px] uppercase tracking-widest text-[#D4AF37] mb-1">
            {existingReview ? "Edit Your Review" : "Write a Review"}
          </p>
          <h1 className="text-xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wide">
            {product?.name || "Loading..."}
          </h1>
          {product && (
            <p className="text-xs text-[#D0C5AF]/60 mt-1">{product.brand}</p>
          )}
        </div>

        {/* Product Preview */}
        {product && (
          <div className="luxury-panel p-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-sm bg-black overflow-hidden shrink-0">
              <img
                src={product.variants?.[0]?.images?.[0] || product.images?.[0]}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[#D4AF37]">
                {product.brand}
              </p>
              <p className="text-sm font-medium text-white">{product.name}</p>
            </div>
          </div>
        )}

        {/* Review Form */}
        <form onSubmit={handleSubmit} className="luxury-panel p-6 space-y-5">
          {/* Star Rating */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Your Rating <span className="text-red-400">*</span>
            </label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHovered(star)}
                  onMouseLeave={() => setHovered(0)}
                  className="cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    size={28}
                    className={
                      star <= (hovered || rating)
                        ? "text-[#FFE9B0] fill-[#FFE9B0]"
                        : "text-[#30463B]"
                    }
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-2 text-xs text-[#D0C5AF]/60 self-center">
                  {
                    ["", "Poor", "Fair", "Good", "Very Good", "Excellent"][
                      rating
                    ]
                  }
                </span>
              )}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Review Title (Optional)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarise your experience..."
              maxLength={100}
              className="luxury-input-sm w-full"
            />
          </div>

          {/* Comment */}
          <div className="space-y-1.5">
            <label className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
              Your Review (Optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this product..."
              rows={4}
              maxLength={1000}
              className="luxury-input-sm w-full resize-none"
            />
            <p className="text-[10px] text-[#D0C5AF]/40 text-right">
              {comment.length}/1000
            </p>
          </div>

          {/* Optional Images */}
          <div className="space-y-2">
            <label className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60 flex items-center gap-1.5">
              Add Photos{" "}
              <span className="text-[#D0C5AF]/40 normal-case">
                (optional, max 3)
              </span>
            </label>
            <div className="flex gap-2 flex-wrap">
              {/* Existing saved images */}
              {existingImages.map((src, i) => (
                <div
                  key={`existing-${i}`}
                  className="relative w-20 h-20 rounded-sm overflow-hidden border border-[#FFE9B0]/30"
                >
                  <img
                    src={src}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setExistingImages((p) => p.filter((_, j) => j !== i))
                    }
                    className="absolute top-0.5 right-0.5 bg-black/70 rounded-full p-0.5 text-white cursor-pointer"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              {/* New images */}
              {imagePreviews.map((src, i) => (
                <div
                  key={`new-${i}`}
                  className="relative w-20 h-20 rounded-sm overflow-hidden border border-[#30463B]/60"
                >
                  <img
                    src={src}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedImages((p) => p.filter((_, j) => j !== i));
                      setImagePreviews((p) => p.filter((_, j) => j !== i));
                    }}
                    className="absolute top-0.5 right-0.5 bg-black/70 rounded-full p-0.5 text-white cursor-pointer"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
              {existingImages.length + selectedImages.length < 3 && (
                <label className="w-20 h-20 rounded-sm border border-dashed border-[#30463B] flex flex-col items-center justify-center cursor-pointer hover:border-[#FFE9B0]/40 transition-colors">
                  <span className="text-[#D0C5AF]/40 text-[10px] text-center leading-tight">
                    + Photo
                  </span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (!file) return;
                      const allowedTypes = [
                        "image/jpeg",
                        "image/jpg",
                        "image/png",
                        "image/webp",
                      ];
                      if (!allowedTypes.includes(file.type)) {
                        toast.error(
                          "Please upload an image file (jpg, jpeg, png, webp)",
                        );
                        e.target.value = "";
                        return;
                      }
                      setSelectedImages((p) => [...p, file]);
                      setImagePreviews((p) => [
                        ...p,
                        URL.createObjectURL(file),
                      ]);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="luxury-btn-outline !py-2.5 !px-5 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || rating === 0}
              className="luxury-btn-gold !py-2.5 !px-6 text-xs cursor-pointer disabled:opacity-50"
            >
              {loading
                ? "Submitting..."
                : existingReview
                  ? "Update Review"
                  : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WriteReview;
