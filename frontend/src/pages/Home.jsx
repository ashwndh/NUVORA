import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, User, Star, Watch, Heart, Package, LogOut, AlertCircle, Wallet, Gift } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { fetchCart } from '../redux/slices/cartSlice';
import { fetchWishlist } from '../redux/slices/wishlistSlice'; 
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const Home = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { totalItems } = useSelector((state) => state.cart);
  const { items: wishlistItems } = useSelector((state) => state.wishlist);
  const [trendingProducts, setTrendingProducts] = useState([]);
  const [categories, setCategories] = useState([]);
    const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const searchRef = useRef(null);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setShowAccountMenu(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Debounced live search on Home
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get('/products', { params: { search: trimmed, limit: 5 } });
        if (res.data.success) {
          setSearchResults(res.data.products || []);
          setShowSearchDropdown(true);
        }
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchQuery]);

    const handleLogout = async () => {
    await logout();
    setShowLogoutModal(false);
    setShowAccountMenu(false);
    toast.success('Signed out successfully');
    navigate('/login', { replace: true });
  };

  // Prevent browser back button loop after login
  useEffect(() => {
    if (!user) return;
    window.history.pushState(null, '', window.location.href);
    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  // Fetch live products for trending section & load cart
  useEffect(() => {
    if (user) {
      dispatch(fetchCart());
      dispatch(fetchWishlist());
    }

    const loadHomeData = async () => {
      try {
        const prodRes = await api.get('/products?limit=4&sort=newest');
        if (prodRes.data.success) {
          setTrendingProducts(prodRes.data.products || []);
                  // Fetch real active categories from MongoDB
        const filterRes = await api.get('/products/filters');
        if (filterRes.data.success) {
          setCategories(filterRes.data.categories || []);
        }
        }
      } catch (err) {
        console.error('Failed to load trending products:', err);
      } finally {
        setLoadingProducts(false);
      }
    };

    loadHomeData();
  }, [dispatch, user]);

  // Search input handler
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/shop');
    }
  };

    // Select Curated Categories with Priority: Luxury (1st) -> Chronograph (2nd) -> Skeleton (3rd)
  // If any of these 3 are deleted/missing, fills with the next active category
  const curatedCategories = (() => {
    const priorityKeywords = ['luxury', 'chronograph', 'skeleton'];
    const result = [];

    // 1. Pick preferred categories in exact priority order
    priorityKeywords.forEach((keyword) => {
      const match = categories.find(
        (cat) =>
          cat.name.toLowerCase().includes(keyword) &&
          !result.some((c) => c._id === cat._id)
      );
      if (match) {
        result.push(match);
      }
    });

    // 2. If any of the 3 slots are empty, fill with the next available active categories
    categories.forEach((cat) => {
      if (result.length < 3 && !result.some((c) => c._id === cat._id)) {
        result.push(cat);
      }
    });

    return result;
  })();

  return (
    <div className="min-h-screen bg-[#0C0C0C] text-[#F5F0E8] flex flex-col font-sans selection:bg-[#E5C378] selection:text-[#111]">
      
      {/* ---------------- 1. NAVBAR ---------------- */}
      <header className="absolute top-0 left-0 right-0 z-50 px-6 sm:px-12 py-5 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="text-xl sm:text-2xl font-serif font-bold text-[#D4AF37] tracking-[0.2em]">
          NUVORA
        </Link>

        {/* Center Pill Search Bar (Functional) */}
               {/* Center Pill Search Bar (Clickable Search Icon & Enter) */}
              <form
          ref={searchRef}
          onSubmit={handleSearchSubmit}
          className="hidden md:flex items-center w-full max-w-md mx-8 relative"
        >
          <input
            type="text"
            value={searchQuery}
            onFocus={() => searchResults.length > 0 && setShowSearchDropdown(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search men's luxury timepieces..."
            className="w-full bg-[#181818]/80 text-xs text-gray-200 placeholder:text-gray-400 pl-5 pr-11 py-2.5 rounded-full border border-gray-700/60 focus:outline-none focus:border-[#D4AF37] transition-colors backdrop-blur-sm"
          />
          <button
            type="submit"
            title="Search"
            className="absolute right-3.5 text-[#D4AF37] hover:text-[#FFE9B0] p-1 transition-colors cursor-pointer"
          >
            <Search size={16} />
          </button>

          {showSearchDropdown && searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-full mt-2 rounded-sm bg-[#0E1A15] border border-[#30463B] shadow-2xl overflow-hidden z-50">
              {searching ? (
                <p className="px-4 py-3 text-xs text-[#D0C5AF]/60">Searching...</p>
              ) : searchResults.length === 0 ? (
                <p className="px-4 py-3 text-xs text-[#D0C5AF]/60">No timepieces found</p>
              ) : (
                <>
                  {searchResults.map((p) => {
                    const img = p.variants?.[0]?.images?.[0] || p.images?.[0];
                    const price = p.variants?.[0]?.salePrice || p.variants?.[0]?.regularPrice || p.salePrice || p.regularPrice || 0;
                    return (
                      <Link
                        key={p._id}
                        to={`/product/${p._id}`}
                        onClick={() => setShowSearchDropdown(false)}
                        className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#172A21] transition-colors border-b border-[#30463B]/30 last:border-b-0"
                      >
                        <div className="w-10 h-10 rounded-sm bg-black border border-[#30463B]/50 overflow-hidden shrink-0">
                          {img && <img src={img} alt={p.name} className="w-full h-full object-cover" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-white truncate">{p.name}</p>
                          <p className="text-[10px] text-[#D4AF37] uppercase tracking-wider truncate">
                            {p.brand?.name || p.brand || 'NUVORA'}
                          </p>
                        </div>
                        <span className="text-xs font-mono font-bold text-[#FFE9B0] shrink-0">
                          ₹{Number(price).toLocaleString('en-IN')}
                        </span>
                      </Link>
                    );
                  })}
                  <button
                    type="submit"
                    className="w-full py-2.5 text-[11px] uppercase tracking-wider text-[#FFE9B0] bg-[#14221B] hover:bg-[#1A2D24] border-t border-[#30463B]/50 font-semibold cursor-pointer"
                  >
                    View all results for "{searchQuery.trim()}"
                  </button>
                </>
              )}
            </div>
          )}
        </form>

        {/* Right Icon Actions */}
        <div className="flex items-center gap-5 sm:gap-6 text-gray-300">
          {/* Wishlist */}
          <Link to="/wishlist" title="Wishlist" className="relative hover:text-[#D4AF37] transition-colors">
            <Heart size={19} />
            {wishlistItems?.length > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-[#D4AF37] text-[#131313] text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow">
                {wishlistItems.length}
    </span>
  )}
</Link>
          {/* Shopping Bag with live counter badge */}
          <Link to="/cart" title="Cart" className="relative hover:text-[#D4AF37] transition-colors">
            <ShoppingBag size={19} />
            {totalItems > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-[#FFE9B0] text-[#131313] text-[9px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow">
                {totalItems}
              </span>
            )}
          </Link>
          

               {/* User Profile Dropdown / Sign In */}
          {user ? (
            <div className="relative" ref={accountMenuRef}>
              <button
                type="button"
                onClick={() => setShowAccountMenu((prev) => !prev)}
                title={user.name}
                className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <User size={19} />
                <span className="hidden lg:inline text-xs text-[#D4AF37] font-medium tracking-wider">
                  {user.name.split(' ')[0]}
                </span>
              </button>

              {showAccountMenu && (
                <div className="absolute right-0 mt-3 w-52 rounded-sm bg-[#0E1A15] border border-[#30463B] shadow-2xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#30463B]/50">
                    <p className="text-xs font-semibold text-[#FFE9B0] truncate">{user.name}</p>
                    <p className="text-[10px] text-[#D0C5AF]/60 truncate">{user.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setShowAccountMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-[#D0C5AF] hover:bg-[#172A21] hover:text-[#FFE9B0] transition-colors"
                  >
                    <User size={14} />
                    <span>My Profile</span>
                  </Link>
                   <Link
                    to="/orders"
                    onClick={() => setShowAccountMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-[#D0C5AF] hover:bg-[#172A21] hover:text-[#FFE9B0] transition-colors"
                  >
                    <Package size={14} />
                    <span>My Orders</span>
                  </Link>
                  <Link
                    to="/profile?tab=wallet"
                    onClick={() => setShowAccountMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-[#D0C5AF] hover:bg-[#172A21] hover:text-[#FFE9B0] transition-colors"
                  >
                    <Wallet size={14} />
                    <span>My Wallet</span>
                  </Link>
                  <Link
                    to="/profile?tab=referrals"
                    onClick={() => setShowAccountMenu(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-xs text-[#D0C5AF] hover:bg-[#172A21] hover:text-[#FFE9B0] transition-colors"
                  >
                    <Gift size={14} />
                    <span>Referrals</span>
                  </Link>
                            <div className="border-t border-[#30463B]/50 mt-1 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAccountMenu(false);
                        setShowLogoutModal(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-red-400 hover:bg-red-950/40 transition-colors cursor-pointer text-left"
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              title="Sign In"
              className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5"
            >
              <User size={19} />
            </Link>
          )}

        </div>
      </header>

      {/* ---------------- 2. HERO SECTION (Clear Video, No Excessive Darkness) ---------------- */}
      <section className="relative min-h-[92vh] flex items-center px-6 sm:px-16 pt-24 pb-16 overflow-hidden">
        {/* Video Background */}
                {/* Video Background - Restored Original Luxury Darkness */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover object-center brightness-[0.90] contrast-125"
          >
            <source src="https://nuvora-aswanth-bucket.s3.ap-southeast-2.amazonaws.com/videos/watch-hero.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C] via-transparent to-black/60" />
        </div>

               {/* Hero Content */}
        <div className="relative z-10 max-w-xl space-y-6">
          <span className="text-[11px] uppercase tracking-[0.3em] text-[#D4AF37] font-semibold block">
            Exclusive Men&apos;s Haute Horlogerie
          </span>

          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-white tracking-tight leading-[1.15]">
            Time, Reimagined.
          </h1>

          <p className="text-xs sm:text-sm text-gray-300/90 leading-relaxed font-light pr-4">
            An exclusive vault of certified luxury, chronograph, and mechanical timepieces curated exclusively for gentlemen of distinction. Experience horology at its finest.
          </p>

          <div className="pt-2 flex items-center gap-4">
            <Link to="/shop" className="home-btn-cta">
              SHOP NOW
            </Link>

            {user ? (
              <Link to="/profile" className="home-btn-outline">
                MY ACCOUNT
              </Link>
            ) : (
              <Link
                to="/login"
                className="border border-[#D4AF37]/80 text-[#D4AF37] hover:bg-[#D4AF37]/10 text-[11px] font-semibold tracking-[0.18em] uppercase px-7 py-3 rounded-sm transition-all bg-black/30 backdrop-blur-sm"
              >
                SIGN IN
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* ---------------- 3. CURATED COLLECTIONS (Exact Figma) ---------------- */}
      <section id="collections" className="py-20 px-6 sm:px-16 max-w-7xl mx-auto w-full">
              {/* Section Header with VIEW ALL */}
        <div className="flex items-end justify-between mb-10 pb-3 border-b border-gray-800/80">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-medium text-white tracking-wide">
              Curated Collections
            </h2>
            <div className="w-10 h-0.5 bg-[#D4AF37] mt-2" />
          </div>

          <Link
            to="/shop"
            className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37] hover:underline"
          >
            VIEW ALL
          </Link>
        </div>


        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {curatedCategories.length > 0 ? (
            curatedCategories.map((cat, idx) => {
              // Curated luxury background images as fallbacks
              const bgImages = [
                'https://images.unsplash.com/photo-1526045431048-f857369baa09?auto=format&fit=crop&w=1200&q=85',
                'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80',
                'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80',
              ];

              const isLargeCard = idx === 0;

              return (
                <Link
                  key={cat._id}
                  to={`/shop?category=${cat._id}`}
                  className={`${
                    isLargeCard ? 'lg:col-span-6' : 'lg:col-span-3'
                  } relative rounded-sm overflow-hidden group min-h-[380px] bg-[#141414] border border-gray-800/80 flex flex-col justify-end p-8`}
                >
                  {/* First product image or curated fallback */}
                  <img
                    src={cat.image || bgImages[idx % bgImages.length]}
                    alt={cat.name}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-[0.7] contrast-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent" />

                  <div className="relative z-10 space-y-1">
                    <span className="text-[10px] uppercase tracking-[0.25em] text-[#D4AF37] font-bold block">
                      COLLECTION
                    </span>
                    <h3 className="text-2xl font-serif font-medium text-white group-hover:text-[#FFE9B0] transition-colors">
                      {cat.name}
                    </h3>

                    {/* Category Description */}
                    {cat.description && (
                      <p className="text-xs text-gray-300/85 font-light line-clamp-2 max-w-sm pt-0.5">
                        {cat.description}
                      </p>
                    )}

                    <span className="text-[10px] font-bold tracking-[0.25em] text-[#D4AF37] uppercase block pt-1 group-hover:underline">
                      EXPLORE
                    </span>
                  </div>
                </Link>
              );
            })
          ) : (
            <div className="col-span-12 text-center py-16 luxury-panel">
              <p className="text-xs text-gray-400 uppercase tracking-wider">
                No active categories found in vault.
              </p>
              <Link to="/shop" className="luxury-btn-gold mt-4 inline-block text-xs">
                Explore All Timepieces
              </Link>
            </div>
          )}
        </div>


      </section>

      {/* ---------------- 4. TRENDING MASTERPIECES (Exact Figma + Functional Links) ---------------- */}
      <section className="py-16 px-6 sm:px-16 max-w-7xl mx-auto w-full">
        {/* Section Header */}
        <div className="flex items-end justify-between mb-10 pb-3 border-b border-gray-800/80">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-medium text-white tracking-wide">
              Trending Masterpieces
            </h2>
            <div className="w-10 h-0.5 bg-[#D4AF37] mt-2" />
          </div>

          <Link
            to="/shop"
            className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37] hover:underline"
          >
            VIEW ALL
          </Link>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loadingProducts ? (
            [1, 2, 3, 4].map((n) => (
              <div key={n} className="home-watch-card p-4 animate-pulse">
                <div className="aspect-square bg-[#1A1A1A] rounded mb-4" />
                <div className="h-3 bg-[#1A1A1A] w-1/3 mb-2 rounded" />
                <div className="h-4 bg-[#1A1A1A] w-3/4 mb-3 rounded" />
                <div className="h-4 bg-[#1A1A1A] w-1/2 rounded" />
              </div>
            ))
          ) : trendingProducts.length === 0 ? (
            <div className="col-span-4 text-center py-16 luxury-panel">
              <Watch size={40} className="mx-auto text-gray-600 mb-3" />
              <p className="text-xs text-gray-400">No timepieces currently available.</p>
              <Link to="/shop" className="luxury-btn-gold mt-4 inline-block">
                Visit Catalog
              </Link>
            </div>
          ) : (
            trendingProducts.map((watch) => {
              const hasDiscount = watch.salePrice && watch.salePrice < watch.regularPrice;
              const effectivePrice = hasDiscount ? watch.salePrice : watch.regularPrice;

              return (
                <Link
                  key={watch._id}
                  to={`/product/${watch._id}`}
                  className="home-watch-card group"
                >
                  {/* Image Frame */}
                  <div className="relative aspect-square bg-[#1A1A1A] overflow-hidden">
                    {watch.images && watch.images.length > 0 ? (
                      <img
                        src={watch.images[0]}
                        alt={watch.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 brightness-95"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Watch size={40} className="text-gray-600" />
                      </div>
                    )}
                    {watch.stock === 0 ? (
                      <span className="absolute top-3 right-3 bg-red-950/90 text-red-300 text-[10px] font-semibold px-2 py-0.5 rounded-sm border border-red-500/40">
                        SOLD OUT
                      </span>
                    ) : hasDiscount ? (
                      <span className="absolute top-3 right-3 bg-[#FFE9B0] text-[#131313] text-[10px] font-semibold px-2 py-0.5 rounded-sm shadow">
                        SALE
                      </span>
                    ) : null}
                  </div>

                  {/* Watch Details */}
                  <div className="p-5 text-center flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase tracking-[0.25em] text-gray-400 block mb-1">
                        {watch.brand}
                      </span>
                      <h3 className="text-sm font-serif font-medium text-white tracking-wide group-hover:text-[#D4AF37] transition-colors truncate">
                        {watch.name}
                      </h3>

                      {/* Stars Rating */}
                      <div className="flex items-center justify-center gap-1.5 mt-2">
                        <span className="text-xs text-gray-300 font-medium">4.9</span>
                        <div className="flex text-[#D4AF37]">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={11} fill="#D4AF37" strokeWidth={0} />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-gray-800/60">
                      <span className="text-base font-bold text-white tracking-wide">
                        ₹{effectivePrice.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </section>

      {/* ---------------- 5. FOOTER---------------- */}
      <footer className="home-footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-10 border-b border-gray-400/60">
          <div className="space-y-2 max-w-sm">
            <h4 className="text-xl font-serif font-bold tracking-[0.2em] text-[#111]">
              NUVORA
            </h4>
         <p className="text-xs text-gray-700 leading-relaxed font-light">
            Curators of fine horology. Delivering exceptional timepieces for discerning gentlemen.
        </p>
          </div>

          <div className="flex flex-wrap gap-8 text-xs font-semibold tracking-wider text-gray-800 uppercase">
            <Link to="/shop" className="hover:text-black cursor-pointer">
              SHOP
            </Link>
            <Link to="/shop" className="hover:text-black cursor-pointer">
              CATEGORIES
            </Link>
            <span className="hover:text-black cursor-pointer">PRIVACY POLICY</span>
            <span className="hover:text-black cursor-pointer">CONTACT US</span>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 text-center text-xs text-gray-600">
          © 2026 NUVORA. All rights reserved.
        </div>
          </footer>

      {showLogoutModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center text-red-400 mx-auto mb-4">
              <AlertCircle size={24} />
            </div>
            <h3 className="luxury-modal-title !mb-2">CONFIRM LOGOUT</h3>
            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              Are you sure you want to sign out of your NUVORA account?
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="luxury-btn-outline !py-2 !px-4"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="bg-red-500/80 hover:bg-red-600 text-white px-5 py-2 rounded-sm text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Home;