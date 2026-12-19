import { useState, useEffect, useRef } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import {
  Search,
  X,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Watch,
  Heart,
} from "lucide-react";
import Navbar from "../components/Navbar";
import api from "../api/axios";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { toggleWishlist } from "../redux/slices/wishlistSlice";
import { useAuth } from "../context/AuthContext";

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useAuth();
  const { items: wishlistItems } = useSelector((state) => state.wishlist);
  const [togglingWishlist, setTogglingWishlist] = useState({});

  const handleToggleWishlist = async (e, product, defaultVariant) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast.error("Please sign in to save timepieces to your wishlist.");
      navigate("/login", { state: { from: "/shop" } });
      return;
    }

    if (togglingWishlist[product._id]) return;
    setTogglingWishlist((prev) => ({ ...prev, [product._id]: true }));

    try {
      const variantPhoto =
        (defaultVariant?.images && defaultVariant.images[0]) ||
        product.images?.[0] ||
        null;

      const resultAction = await dispatch(
        toggleWishlist({
          ...product,
          selectedVariant: defaultVariant,
          displayImage: variantPhoto,
        }),
      );

      if (toggleWishlist.fulfilled.match(resultAction)) {
        const targetKey = defaultVariant
          ? `${product._id}-${defaultVariant.color}`
          : `${product._id}-default`;
        const nowInWishlist = resultAction.payload.some(
          (item) => (item.wishlistKey || item._id) === targetKey,
        );
        toast.success(
          nowInWishlist
            ? `Saved "${product.name}" to your wishlist`
            : `Removed "${product.name}" from wishlist`,
        );
      } else {
        toast.error(resultAction.payload || "Failed to update wishlist");
      }
    } finally {
      setTogglingWishlist((prev) => ({ ...prev, [product._id]: false }));
    }
  };
  

  // Products & Filter Metadata state
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter & Query States (Initialize from URL or default)
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") || "",
  );
  const [activeSearch, setActiveSearch] = useState(
    searchParams.get("search") || "",
  );
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get("category") || "all",
  );
  const [selectedBrand, setSelectedBrand] = useState(
    searchParams.get("brand") || "all",
  );
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [debouncedMinPrice, setDebouncedMinPrice] = useState(
    searchParams.get("minPrice") || "",
  );
  const [debouncedMaxPrice, setDebouncedMaxPrice] = useState(
    searchParams.get("maxPrice") || "",
  );
  const [sort, setSort] = useState(searchParams.get("sort") || "newest");
  const [currentPage, setCurrentPage] = useState(
    parseInt(searchParams.get("page"), 10) || 1,
  );

  // Pagination info
  const [pagination, setPagination] = useState({
    totalPages: 1,
    totalProducts: 0,
    limit: 9,
  });

  // Mobile Filter Drawer Toggle
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // 1. Fetch Categories & Brands for the filter sidebar
  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const response = await api.get("/products/filters");
        if (response.data.success) {
          setCategories(response.data.categories || []);
          setBrands(response.data.brands || []);
        }
      } catch (error) {
        console.error("Failed to load filter metadata:", error);
      }
    };
    fetchMetadata();
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmed = searchInput.trim();
      if (trimmed !== activeSearch) {
        setActiveSearch(trimmed);
        setCurrentPage(1);
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [searchInput]);

  // 2. Fetch Public Products based on search, sort, filter & page
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMinPrice(minPrice);
      setDebouncedMaxPrice(maxPrice);
    }, 500);

    return () => clearTimeout(timer);
  }, [minPrice, maxPrice]);

  // 3. Fetch Public Products based on search, sort, filter & page
  useEffect(() => {
    if (
      debouncedMinPrice !== "" &&
      debouncedMaxPrice !== "" &&
      Number(debouncedMinPrice) >= Number(debouncedMaxPrice)
    ) {
      return;
    }

    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = {
          page: currentPage,
          limit: 9,
          sort,
        };

        if (activeSearch) params.search = activeSearch;
        if (selectedCategory && selectedCategory !== "all")
          params.category = selectedCategory;
        if (selectedBrand && selectedBrand !== "all")
          params.brand = selectedBrand;
        if (debouncedMinPrice !== "") params.minPrice = debouncedMinPrice;
        if (debouncedMaxPrice !== "") params.maxPrice = debouncedMaxPrice;

        const response = await api.get("/products", { params });

        if (response.data.success) {
          setProducts(response.data.products || []);
          setPagination({
            totalPages: response.data.totalPages || 1,
            totalProducts: response.data.totalProducts || 0,
            limit: response.data.limit || 9,
          });
        }
      } catch (error) {
        console.error("Failed to fetch public products:", error);
      } finally {
        setLoading(false);
      }
    };

      fetchProducts();
  }, [
    currentPage,
    activeSearch,
    selectedCategory,
    selectedBrand,
    debouncedMinPrice,
    debouncedMaxPrice,
    sort,
  ]);

   const skipUrlSyncRef = useRef(false);
  const searchParamsRef = useRef(searchParams);
  const setSearchParamsRef = useRef(setSearchParams);
  searchParamsRef.current = searchParams;
  setSearchParamsRef.current = setSearchParams;

  // Sync URL query params with active filters (push to history so Back steps through filter changes)
  useEffect(() => {
    if (skipUrlSyncRef.current) {
      skipUrlSyncRef.current = false;
      return;
    }

    const nextParams = {};
    if (activeSearch) nextParams.search = activeSearch;
    if (selectedCategory && selectedCategory !== "all")
      nextParams.category = selectedCategory;
    if (selectedBrand && selectedBrand !== "all")
      nextParams.brand = selectedBrand;
    if (debouncedMinPrice !== "") nextParams.minPrice = debouncedMinPrice;
    if (debouncedMaxPrice !== "") nextParams.maxPrice = debouncedMaxPrice;
    if (sort && sort !== "newest") nextParams.sort = sort;
    if (currentPage > 1) nextParams.page = String(currentPage);

    const nextQuery = new URLSearchParams(nextParams).toString();
    if (nextQuery !== searchParamsRef.current.toString()) {
      setSearchParamsRef.current(nextParams);
    }
  }, [
    currentPage,
    activeSearch,
    selectedCategory,
    selectedBrand,
    debouncedMinPrice,
    debouncedMaxPrice,
    sort,
  ]);

  // Update states when user navigates with browser Back/Forward buttons
  useEffect(() => {
    const urlSearch = searchParams.get("search") || "";
    const urlCategory = searchParams.get("category") || "all";
    const urlBrand = searchParams.get("brand") || "all";
    const urlMin = searchParams.get("minPrice") || "";
    const urlMax = searchParams.get("maxPrice") || "";
    const urlSort = searchParams.get("sort") || "newest";
    const urlPage = parseInt(searchParams.get("page"), 10) || 1;

    if (
      urlSearch !== activeSearch ||
      urlCategory !== selectedCategory ||
      urlBrand !== selectedBrand ||
      urlMin !== debouncedMinPrice ||
      urlMax !== debouncedMaxPrice ||
      urlSort !== sort ||
      urlPage !== currentPage
    ) {
      skipUrlSyncRef.current = true;
      setSearchInput(urlSearch);
      setActiveSearch(urlSearch);
      setSelectedCategory(urlCategory);
      setSelectedBrand(urlBrand);
      setMinPrice(urlMin);
      setMaxPrice(urlMax);
      setDebouncedMinPrice(urlMin);
      setDebouncedMaxPrice(urlMax);
      setSort(urlSort);
      setCurrentPage(urlPage);
    }
  }, [searchParams]);

  // Handle Search Submit
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setActiveSearch(searchInput.trim());
    setCurrentPage(1);
  };

  // Handle Clear Search
  const handleClearSearch = () => {
    setSearchInput("");
    setActiveSearch("");
    setCurrentPage(1);
  };

  // Reset All Filters
  const handleResetFilters = () => {
    setSearchInput("");
    setActiveSearch("");
    setSelectedCategory("all");
    setSelectedBrand("all");
    setMinPrice("");
    setMaxPrice("");
    setDebouncedMinPrice("");
    setDebouncedMaxPrice("");
    setSort("newest");
    setCurrentPage(1);
  };
  // Find currently selected category object for header title & description
  const currentCategory = categories.find((c) => c._id === selectedCategory);
  const currentBrand = brands.find(
    (b) =>
      (typeof b === "object" ? b.name : b).toLowerCase() ===
      selectedBrand.toLowerCase(),
  );
  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Page Header / Breadcrumbs */}
      <div className="border-b border-[#30463B]/50 bg-[#121E19]/60 backdrop-blur-sm py-6 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start justify-between gap-4">
          {" "}
          <div>
            {/* Breadcrumb Navigation */}
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
              <Link to="/" className="hover:text-[#FFE9B0] transition-colors">
                Home
              </Link>
              <span>/</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("all");
                  setSelectedBrand("all");
                }}
                className="hover:text-[#FFE9B0] transition-colors cursor-pointer"
              >
                Collections
              </button>
              {currentBrand && (
                <>
                  <span>/</span>
                  <span className="text-[#FFE9B0]">
                    {currentBrand.name || currentBrand}
                  </span>
                </>
              )}
              {currentCategory && (
                <>
                  <span>/</span>
                  <span className="text-[#FFE9B0]">{currentCategory.name}</span>
                </>
              )}
            </div>

            {/* Dynamic Title (Brand or Category) */}
            <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
              {currentBrand
                ? currentCategory
                  ? `${currentBrand.name || currentBrand} — ${currentCategory.name}`
                  : currentBrand.name || currentBrand
                : currentCategory
                  ? currentCategory.name
                  : "HAUTE HORLOGERIE"}
            </h1>

            {/* Dynamic Description (Shows Brand Description when Brand is selected!) */}
            <p className="text-xs sm:text-sm text-[#D0C5AF]/80 max-w-2xl mt-1.5 font-light leading-relaxed min-h-[40px] line-clamp-2 flex items-center">
              {currentBrand?.description ||
                currentCategory?.description ||
                "Explore our curated vault of certified Haute Horlogerie timepieces."}
            </p>
          </div>
          {/* Search Bar with Clear Button */}
          <form
            onSubmit={handleSearchSubmit}
            className="w-full sm:w-80 relative flex items-center"
          >
            <input
              type="text"
              placeholder="Search by watch or brand..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="luxury-input-sm !pr-16"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-10 text-gray-400 hover:text-white p-1"
                title="Clear Search"
              >
                <X size={14} />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 text-[#FFE9B0] hover:text-[#ebd59f] p-1"
              title="Search"
            >
              <Search size={16} />
            </button>
          </form>
        </div>
      </div>

      {/* Main Catalog Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 flex-1 w-full">
        {/* Top Controls Bar (Mobile filter toggle, results count, sorting) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#30463B]/40">
          <div className="flex items-center gap-4">
            {/* Mobile Filter Button */}
            <button
              onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
              className="lg:hidden luxury-btn-outline !py-2 !px-3"
            >
              <SlidersHorizontal size={14} />
              <span>Filters</span>
            </button>

            <p className="text-xs text-[#D0C5AF]/70 tracking-wider">
              SHOWING{" "}
              <span className="text-[#FFE9B0] font-semibold">
                {products.length}
              </span>{" "}
              OF{" "}
              <span className="text-[#FFE9B0] font-semibold">
                {pagination.totalProducts}
              </span>{" "}
              TIMEPIECES
            </p>
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#D0C5AF]/70 uppercase tracking-wider hidden sm:inline">
              Sort By:
            </span>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setCurrentPage(1);
              }}
              className="luxury-input-sm !w-auto !py-1.5 !px-3 bg-[#161616] cursor-pointer"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A - Z</option>
              <option value="name-desc">Name: Z - A</option>
            </select>
          </div>
        </div>

        {/* Content Layout: Left Sidebar + Right Products Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pt-8">
          {/* ================= 1. FILTER SIDEBAR (Desktop + Mobile) ================= */}
          <aside
            className={`lg:block ${
              mobileFilterOpen ? "block" : "hidden"
            } lg:col-span-1 space-y-6`}
          >
            <div className="luxury-panel space-y-6">
              <div className="flex items-center justify-between pb-3 border-b border-[#30463B]/60">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-[#E5E2E1]">
                  Refine Timepieces
                </h3>
                <button
                  onClick={handleResetFilters}
                  className="text-[11px] text-[#FFE9B0]/80 hover:text-[#FFE9B0] flex items-center gap-1 uppercase tracking-wider"
                  title="Reset all filters"
                >
                  <RotateCcw size={12} />
                  Reset
                </button>
              </div>

              {/* Category Filter */}
              <div>
                <label className="luxury-label-sm">Categories</label>
                <div className="space-y-1.5 mt-2 max-h-48 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("all");
                      setCurrentPage(1);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-sm text-xs transition-colors flex items-center justify-between ${
                      selectedCategory === "all"
                        ? "bg-[#FFE9B0]/15 text-[#FFE9B0] font-semibold border-l-2 border-[#FFE9B0]"
                        : "border-l-2 border-transparent text-[#D0C5AF]/70 hover:bg-[#1C1B1B] hover:text-[#E5E2E1]"
                    }`}
                  >
                    <span>All Categories</span>
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat._id}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat._id);
                        setCurrentPage(1);
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-sm text-xs transition-colors flex items-center justify-between ${
                        selectedCategory === cat._id
                          ? "bg-[#FFE9B0]/15 text-[#FFE9B0] font-semibold border-l-2 border-[#FFE9B0]"
                          : "border-l-2 border-transparent text-[#D0C5AF]/70 hover:bg-[#1C1B1B] hover:text-[#E5E2E1]"
                      }`}
                    >
                      <span className="truncate">{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Brand Filter */}
              <div>
                <label className="luxury-label-sm">Brands</label>
                <div className="space-y-1.5 mt-2 max-h-44 overflow-y-auto pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBrand("all");
                      setCurrentPage(1);
                    }}
                    className={`w-full text-left px-3 py-1.5 rounded-sm text-xs transition-colors ${
                      selectedBrand === "all"
                        ? "bg-[#FFE9B0]/15 text-[#FFE9B0] font-semibold border-l-2 border-[#FFE9B0]"
                        : "text-[#D0C5AF]/70 hover:bg-[#1C1B1B] hover:text-[#E5E2E1]"
                    }`}
                  >
                    All Brands
                  </button>
                  {brands.map((b) => {
                    const bName = typeof b === "object" ? b.name : b;
                    const isSelected =
                      selectedBrand.toLowerCase() === bName.toLowerCase();

                    return (
                      <button
                        key={bName}
                        type="button"
                        onClick={() => {
                          setSelectedBrand(bName);
                          setCurrentPage(1);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-sm text-xs transition-colors ${
                          isSelected
                            ? "bg-[#FFE9B0]/15 text-[#FFE9B0] font-semibold border-l-2 border-[#FFE9B0]"
                            : "text-[#D0C5AF]/70 hover:bg-[#1C1B1B] hover:text-[#E5E2E1]"
                        }`}
                      >
                        {bName}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Price Range Filter */}
              <div>
                <label className="luxury-label-sm">Price Range (₹)</label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Min"
                    value={minPrice}
                    onKeyDown={(e) => {
                      if (e.key === "-" || e.key === "e") e.preventDefault();
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "" || Number(val) >= 0) {
                        setMinPrice(val);
                        setCurrentPage(1);
                      }
                    }}
                    className={`luxury-input-sm ${
                      minPrice !== "" &&
                      maxPrice !== "" &&
                      Number(minPrice) >= Number(maxPrice)
                        ? "!border-red-500/70 focus:!border-red-500"
                        : ""
                    }`}
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Max"
                    value={maxPrice}
                    onKeyDown={(e) => {
                      if (e.key === "-" || e.key === "e") e.preventDefault();
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "" || Number(val) >= 0) {
                        setMaxPrice(val);
                        setCurrentPage(1);
                      }
                    }}
                    className={`luxury-input-sm ${
                      minPrice !== "" &&
                      maxPrice !== "" &&
                      Number(minPrice) >= Number(maxPrice)
                        ? "!border-red-500/70 focus:!border-red-500"
                        : ""
                    }`}
                  />
                </div>
                {minPrice !== "" &&
                  maxPrice !== "" &&
                  Number(minPrice) >= Number(maxPrice) && (
                    <p className="text-red-400 text-[11px] mt-1.5 leading-tight font-medium">
                      Min price must be less than Max price
                    </p>
                  )}
              </div>
            </div>
          </aside>

          {/* ================= 2. PRODUCTS GRID ================= */}
          <main className="lg:col-span-3 min-h-[550px]">
            {" "}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="home-watch-card p-4 animate-pulse">
                    <div className="w-full aspect-square bg-[#1C1B1B] rounded-sm mb-4" />
                    <div className="h-3 bg-[#1C1B1B] w-1/3 rounded mb-2" />
                    <div className="h-4 bg-[#1C1B1B] w-3/4 rounded mb-4" />
                    <div className="h-4 bg-[#1C1B1B] w-1/2 rounded" />
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="luxury-panel text-center py-20 px-6">
                <Watch size={48} className="mx-auto text-[#FFE9B0]/40 mb-4" />
                <h3 className="text-lg font-heading font-medium text-[#E5E2E1] uppercase tracking-wider mb-2">
                  No Timepieces Found
                </h3>
                <p className="text-xs text-[#D0C5AF]/70 max-w-md mx-auto mb-6">
                  We could not find any luxury watches matching your search or
                  filter preferences. Try resetting filters to explore our full
                  collection.
                </p>
                <button
                  onClick={handleResetFilters}
                  className="luxury-btn-gold"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => {
                  const hasDiscount =
                    product.salePrice &&
                    product.salePrice < product.regularPrice;
                  const discountPercent = hasDiscount
                    ? Math.round(
                        ((product.regularPrice - product.salePrice) /
                          product.regularPrice) *
                          100,
                      )
                    : 0;
                  const defaultVariant =
                    product.variants && product.variants.length > 0
                      ? product.variants.find((v) => v.isDefault) ||
                        product.variants.find((v) => v.stock > 0) ||
                        product.variants[0]
                      : null;
                  const cardImage =
                    defaultVariant?.images?.[0] || product.images?.[0];
                  const targetKey = defaultVariant
                    ? `${product._id}-${defaultVariant.color}`
                    : `${product._id}-default`;
                  const isInWishlist = wishlistItems.some(
                    (item) => (item.wishlistKey || item._id) === targetKey,
                  );

                  return (
                    <Link
                      key={product._id}
                      to={`/product/${product._id}`}
                      className="home-watch-card group relative flex flex-col p-4 bg-[#141414] border border-[#30463B]/40 hover:border-[#FFE9B0]/60 transition-all duration-300"
                    >
                      {/* Badge (Out of Stock / Discount / Low Stock) */}
                      <div className="absolute top-6 left-6 z-10 flex flex-col gap-1.5">
                        {product.stock === 0 ? (
                          <span className="bg-red-950/80 text-red-300 border border-red-500/40 text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-sm">
                            Out of Stock
                          </span>
                        ) : product.stock <= 5 ? (
                          <span className="bg-amber-950/80 text-amber-300 border border-amber-500/40 text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-sm">
                            Only {product.stock} Left
                          </span>
                        ) : null}

                        {hasDiscount && (
                          <span className="bg-[#FFE9B0] text-[#131313] text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-sm shadow">
                            {discountPercent}% OFF
                          </span>
                        )}
                      </div>
                      {/* Wishlist Heart Button */}
                      <button
                        type="button"
                        onClick={(e) =>
                          handleToggleWishlist(e, product, defaultVariant)
                        }
                        title={
                          isInWishlist
                            ? "Remove from Wishlist"
                            : "Add to Wishlist"
                        }
                        className={`absolute top-6 right-6 z-10 p-2 rounded-full backdrop-blur-sm border transition-all cursor-pointer ${
                          isInWishlist
                            ? "bg-[#FFE9B0]/20 border-[#FFE9B0]/60 text-[#FFE9B0]"
                            : "bg-[#141414]/70 border-white/15 text-[#D0C5AF] hover:text-[#FFE9B0] hover:border-[#FFE9B0]/50"
                        }`}
                      >
                        <Heart
                          size={16}
                          className={isInWishlist ? "fill-[#FFE9B0]" : ""}
                        />
                      </button>

                      {/* Product Image */}
                      <div className="w-full aspect-square bg-[#0C0C0C] rounded-sm overflow-hidden mb-4 flex items-center justify-center relative">
                        {cardImage ? (
                          <img
                            src={cardImage}
                            alt={product.name}
                            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <Watch size={40} className="text-gray-600" />
                        )}
                      </div>

                      {/* Details */}
                      <div className="flex flex-col flex-1">
                        <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold mb-1">
                          {product.brand}
                        </span>
                        <h4 className="text-xs sm:text-sm font-medium text-[#E5E2E1] group-hover:text-[#FFE9B0] transition-colors line-clamp-1 mb-2">
                          {product.name}
                        </h4>

                        {/* Price */}
                        <div className="mt-auto pt-2 flex items-baseline gap-2">
                          {hasDiscount ? (
                            <>
                              <span className="text-sm font-bold text-[#FFE9B0]">
                                ₹{product.salePrice.toLocaleString("en-IN")}
                              </span>
                              <span className="text-xs text-gray-500 line-through">
                                ₹{product.regularPrice.toLocaleString("en-IN")}
                              </span>
                            </>
                          ) : (
                            <span className="text-sm font-bold text-[#FFE9B0]">
                              ₹{product.regularPrice.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
            {/* ================= 3. BACKEND PAGINATION ================= */}
            {!loading && pagination.totalPages > 1 && (
              <div className="mt-12 pt-6 border-t border-[#30463B]/40 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={currentPage === 1}
                  className="luxury-btn-outline !py-2 !px-3 disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                  <span>Prev</span>
                </button>

                <div className="flex items-center gap-1.5">
                  {Array.from(
                    { length: pagination.totalPages },
                    (_, i) => i + 1,
                  ).map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setCurrentPage(num)}
                      className={`w-8 h-8 rounded-sm text-xs font-semibold transition-colors ${
                        currentPage === num
                          ? "bg-[#FFE9B0] text-[#131313]"
                          : "border border-[#4D4635] text-[#D0C5AF] hover:border-[#FFE9B0]"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(pagination.totalPages, prev + 1),
                    )
                  }
                  disabled={currentPage === pagination.totalPages}
                  className="luxury-btn-outline !py-2 !px-3 disabled:opacity-30"
                >
                  <span>Next</span>
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default Shop;
