import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Heart, ShoppingBag, User, Star } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Home = () => {
  const { user } = useAuth();


  // Prevent browser back button from leaving the Home page after login
  useEffect(() => {
    if (!user) return;

    // Push state and capture back button clicks
    window.history.pushState(null, '', window.location.href);

    const handlePopState = () => {
      window.history.pushState(null, '', window.location.href);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]);

  const trendingWatches = [
    {
      id: 1,
      brand: 'GENEVE',
      name: 'Rolex Oyster Perpetual - ...',
      rating: 4.9,
      price: '₹8,50,000',
      badge: 'NEW',
      image:
        'https://images.unsplash.com/photo-1547996160-71dfa63582d8?auto=format&fit=crop&w=700&q=80',
    },
    {
      id: 2,
      brand: 'AETHEL',
      name: 'Slimline Classic',
      rating: 4.8,
      price: '₹85,000',
      image:
        'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=700&q=80',
    },
    {
      id: 3,
      brand: 'VANGUARD',
      name: 'Aqua Terra Deep',
      rating: 4.7,
      price: '₹1,45,500',
      image:
        'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=700&q=80',
    },
    {
      id: 4,
      brand: 'LUMIERE',
      name: 'Tourbillon Skeleton',
      rating: 4.9,
      price: '₹3,99,999',
      image:
        'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=700&q=80',
    },
  ];

  return (
    <div className="min-h-screen bg-[#0C0C0C] text-[#F5F0E8] flex flex-col font-sans selection:bg-[#E5C378] selection:text-[#111]">
      
      {/* ---------------- 1. NAVBAR ---------------- */}
      <header className="absolute top-0 left-0 right-0 z-50 px-6 sm:px-12 py-5 flex items-center justify-between">
        {/* Brand Logo */}
        <Link to="/" className="text-xl sm:text-2xl font-serif font-bold text-[#D4AF37] tracking-[0.2em]">
          NUVORA
        </Link>

        {/* Center Pill Search Bar */}
        <div className="hidden md:flex items-center w-full max-w-md mx-8 relative">
          <Search size={15} className="absolute left-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search curated collections..."
            className="w-full bg-[#181818]/80 text-xs text-gray-200 placeholder:text-gray-400 pl-11 pr-4 py-2 rounded-full border border-gray-700/60 focus:outline-none focus:border-[#D4AF37] transition-colors backdrop-blur-sm"
          />
        </div>

        {/* Right Icon Actions */}
        <div className="flex items-center gap-5 sm:gap-6 text-gray-300">
          <button title="Wishlist" className="hover:text-[#D4AF37] transition-colors">
            <Heart size={19} />
          </button>
          <button title="Cart" className="hover:text-[#D4AF37] transition-colors">
            <ShoppingBag size={19} />
          </button>
          <Link
            to={user ? '/profile' : '/login'}
            title={user ? user.name : 'Sign In'}
            className="hover:text-[#D4AF37] transition-colors flex items-center gap-1.5"
          >
            <User size={19} />
            {user && (
              <span className="hidden lg:inline text-xs text-[#D4AF37] font-medium tracking-wider">
                {user.name.split(' ')[0]}
              </span>
            )}
          </Link>
        </div>
      </header>

      {/* ---------------- 2. HERO SECTION ---------------- */}
      <section className="relative min-h-[92vh] flex items-center px-6 sm:px-16 pt-24 pb-16 overflow-hidden">
           
           
           {/* 4K Ultra-HD Local Video */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="w-full h-full object-cover object-center brightness-[0.80] contrast-125"
          >
            <source src="/watch-hero.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/50 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0C0C0C] via-transparent to-black/60" />
        </div>


        {/* Hero Content */}
        <div className="relative z-10 max-w-xl space-y-6">
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-white tracking-tight leading-[1.15]">
            Time, Reimagined.
          </h1>

          <p className="text-xs sm:text-sm text-gray-300/90 leading-relaxed font-light pr-4">
            Discover watches crafted for every moment, every style, and every generation. Experience
            horology at its finest.
          </p>

          <div className="pt-2 flex items-center gap-4">
            <a
              href="#collections"
             className="home-btn-cta"

              >
              SHOP NOW
            </a>

            {user ? (
              <Link
                to="/profile"
             className="home-btn-outline"

                >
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

      {/* ---------------- 3. CURATED COLLECTIONS ---------------- */}
      <section id="collections" className="py-20 px-6 sm:px-16 max-w-7xl mx-auto w-full">
        <div className="text-center mb-14">
          <h2 className="text-2xl sm:text-3xl font-serif font-medium text-white tracking-wide">
            Curated Collections
          </h2>
          <div className="w-10 h-0.5 bg-[#D4AF37] mx-auto mt-2" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Large Left Card: Men's Luxury */}
          <div className="lg:col-span-6 relative rounded-sm overflow-hidden group min-h-[380px] bg-[#141414] border border-gray-800/80">
            <img
              src="https://images.unsplash.com/photo-1526045431048-f857369baa09?auto=format&fit=crop&w=1200&q=85"
              alt="Men's Luxury"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-[0.75] contrast-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
            <div className="absolute bottom-8 left-8 space-y-1">
              <h3 className="text-2xl font-serif font-medium text-white">Men&apos;s Luxury</h3>
              <span className="text-[10px] font-bold tracking-[0.25em] text-[#D4AF37] uppercase block cursor-pointer hover:underline">
                EXPLORE
              </span>
            </div>
          </div>
          {/* Right Top Card: Chronograph */}
          <div className="lg:col-span-3 relative rounded-sm overflow-hidden group min-h-[380px] bg-[#141414] border border-gray-800/80 flex flex-col justify-end">
            <img
              src="https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=800&q=80"
              alt="Chronograph"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-[0.7]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
            <div className="relative z-10 p-6">
              <h3 className="text-lg font-serif font-medium text-white">Chronograph</h3>
            </div>
          </div>

          {/* Right Bottom Card: Smart */}
          <div className="lg:col-span-3 relative rounded-sm overflow-hidden group min-h-[380px] bg-[#141414] border border-gray-800/80 flex flex-col justify-end">
            <img
              src="https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?auto=format&fit=crop&w=800&q=80"
              alt="Smart"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 brightness-[0.65]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
            <div className="relative z-10 p-6">
              <h3 className="text-lg font-serif font-medium text-white">Smart</h3>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- 4. TRENDING MASTERPIECES ---------------- */}
      <section className="py-16 px-6 sm:px-16 max-w-7xl mx-auto w-full">
        {/* Section Header */}
        <div className="flex items-end justify-between mb-10 pb-3 border-b border-gray-800/80">
          <div>
            <h2 className="text-2xl sm:text-3xl font-serif font-medium text-white tracking-wide">
              Trending Masterpieces
            </h2>
            <div className="w-10 h-0.5 bg-[#D4AF37] mt-2" />
          </div>

          <a
            href="#collections"
            className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37] hover:underline"
          >
            VIEW ALL
          </a>
        </div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {trendingWatches.map((watch) => (
            <div
              key={watch.id}
            className="home-watch-card group"

              >
              {/* Image Frame */}
              <div className="relative aspect-square bg-[#1A1A1A] overflow-hidden">
                <img
                  src={watch.image}
                  alt={watch.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 brightness-95"
                />
                {watch.badge && (
                  <span className="absolute top-3 right-3 bg-black/80 text-gray-300 text-[10px] font-semibold px-2 py-0.5 rounded-sm border border-gray-700">
                    {watch.badge}
                  </span>
                )}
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
                    <span className="text-xs text-gray-300 font-medium">{watch.rating}</span>
                    <div className="flex text-[#D4AF37]">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={11} fill="#D4AF37" strokeWidth={0} />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-800/60">
                  <span className="text-base font-bold text-white tracking-wide">
                    {watch.price}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------- 5. FOOTER (Exact Light Grey) ---------------- */}
         <footer className="home-footer">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8 pb-10 border-b border-gray-400/60">
          <div className="space-y-2 max-w-sm">
            <h4 className="text-xl font-serif font-bold tracking-[0.2em] text-[#111]">
              NUVORA
            </h4>
            <p className="text-xs text-gray-700 leading-relaxed font-light">
              Curators of fine horology. Delivering exceptional timepieces for discerning collectors.
            </p>
          </div>

          <div className="flex flex-wrap gap-8 text-xs font-semibold tracking-wider text-gray-800 uppercase">
            <span className="hover:text-black cursor-pointer">SHOP</span>
            <span className="hover:text-black cursor-pointer">CATEGORIES</span>
            <span className="hover:text-black cursor-pointer">PRIVACY POLICY</span>
            <span className="hover:text-black cursor-pointer">CONTACT US</span>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 text-center text-xs text-gray-600">
          © 2024 NUVORA. All rights reserved.
        </div>
      </footer>

    </div>
  );
};

export default Home;