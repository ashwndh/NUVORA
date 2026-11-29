import { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Star, ArrowLeft, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';

const WriteReview = () => {
  const { productId } = useParams();
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const navigate = useNavigate();

  const [product, setProduct] = useState(null);
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [existingReview, setExistingReview] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [prodRes, checkRes] = await Promise.all([
          api.get(`/products/${productId}`),
          api.get(`/reviews/check?productId=${productId}&orderId=${orderId}`),
        ]);
        if (prodRes.data.success) setProduct(prodRes.data.product);
        if (checkRes.data.reviewed) {
          setExistingReview(checkRes.data.review);
          setRating(checkRes.data.review.rating);
          setTitle(checkRes.data.review.title || '');
          setComment(checkRes.data.review.comment || '');
        }
      } catch {
        toast.error('Failed to load product');
        navigate('/orders');
      }
    };
    if (productId && orderId) fetchData();
  }, [productId, orderId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (rating === 0) return toast.error('Please select a star rating');
    setLoading(true);
    try {
      await api.post('/reviews', {
        productId,
        orderId,
        variantColor: product?.variants?.[0]?.color || '',
        rating,
        title,
        comment,
      });
      setSubmitted(true);
      toast.success('Review submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#0B1713] flex items-center justify-center px-4">
        <div className="text-center space-y-4">
          <CheckCircle size={56} className="mx-auto text-emerald-400" />
          <h2 className="text-xl font-heading text-[#FFE9B0] uppercase tracking-wider">
            Review Submitted
          </h2>
          <p className="text-sm text-[#D0C5AF]/70">Thank you for your feedback!</p>
          <button
            onClick={() => navigate('/orders')}
            className="luxury-btn-gold !py-2.5 !px-6 text-xs cursor-pointer mt-2"
          >
            Back to Orders
          </button>
        </div>
      </div>
    );
  }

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
            {existingReview ? 'Edit Your Review' : 'Write a Review'}
          </p>
          <h1 className="text-xl font-heading font-medium text-[#E5E2E1] uppercase tracking-wide">
            {product?.name || 'Loading...'}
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
              <p className="text-xs uppercase tracking-wider text-[#D4AF37]">{product.brand}</p>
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
                        ? 'text-[#FFE9B0] fill-[#FFE9B0]'
                        : 'text-[#30463B]'
                    }
                  />
                </button>
              ))}
              {rating > 0 && (
                <span className="ml-2 text-xs text-[#D0C5AF]/60 self-center">
                  {['', 'Poor', 'Fair', 'Good', 'Very Good', 'Excellent'][rating]}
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
            <p className="text-[10px] text-[#D0C5AF]/40 text-right">{comment.length}/1000</p>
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
              {loading ? 'Submitting...' : existingReview ? 'Update Review' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WriteReview;