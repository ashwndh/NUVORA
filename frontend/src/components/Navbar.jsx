import { Link, useNavigate } from "react-router-dom";
import {
  User,
  LogOut,
  AlertCircle,
  ShoppingBag,
  Heart,
  Package,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";
import { useState } from "react";
import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { fetchCart } from "../redux/slices/cartSlice";
import { fetchWishlist } from "../redux/slices/wishlistSlice";

const Navbar = () => {
  const { user, logout } = useAuth();
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const navigate = useNavigate();

  const dispatch = useDispatch();
  const { totalItems, initialized: cartInitialized } = useSelector(
    (state) => state.cart,
  );
  const { items: wishlistItems, initialized: wishlistInitialized } =
    useSelector((state) => state.wishlist);
  const wishlistCount = wishlistItems?.length || 0;

  useEffect(() => {
    if (user) {
      if (!cartInitialized) dispatch(fetchCart());
      if (!wishlistInitialized) dispatch(fetchWishlist());
    }
  }, [dispatch, user, cartInitialized, wishlistInitialized]);

  const handleLogout = async () => {
    await logout();
    setShowLogoutModal(false);
    toast.success("logout successfully");
    navigate("/login", { replace: true });
  };

  return (
    <>
      <header className="border-b border-[#30463B]/60 bg-[#161616]/90 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link to="/" className="flex flex-col items-start shrink-0">
            <span className="text-lg sm:text-2xl font-heading font-bold text-[#E5E2E1] tracking-[0.2em] sm:tracking-[0.25em]">
              NUVORA
            </span>
            <span className="text-[8px] sm:text-[9px] uppercase tracking-[0.22em] sm:tracking-[0.3em] text-[#D0C5AF]/70">
              HAUTE HORLOGERIE
            </span>
          </Link>

          {/* Right Actions */}
          <div className="flex items-center gap-1.5 sm:gap-6">
            {/* Wishlist Link with Live Counter Badge */}
            <Link
              to="/wishlist"
              className="relative text-[#D0C5AF] hover:text-[#FFE9B0] transition-colors p-2 flex items-center justify-center"
              title="View Private Wishlist"
            >
              <Heart
                size={20}
                className={
                  wishlistCount > 0 ? "fill-[#FFE9B0]/20 text-[#FFE9B0]" : ""
                }
              />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#D4AF37] text-[#131313] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow">
                  {wishlistCount}
                </span>
              )}
            </Link>
            {/* Shopping Bag with Live Counter Badge */}
            <Link
              to="/cart"
              className="relative text-[#D0C5AF] hover:text-[#FFE9B0] transition-colors p-2 flex items-center justify-center"
              title="View Horological Bag"
            >
              <ShoppingBag size={20} />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#FFE9B0] text-[#131313] text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow">
                  {totalItems}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center gap-2 sm:gap-4">
                <Link
                  to="/orders"
                  className="luxury-btn-outline !py-2 !px-2.5 sm:!px-3 gap-2"
                  title="Track My Orders"
                >
                  <Package size={15} className="text-[#FFE9B0]" />
                  <span className="hidden sm:inline">Orders</span>
                </Link>
                <Link
                  to="/profile"
                  className="luxury-btn-outline !py-2 !px-2.5 sm:!px-3.5 gap-2"
                  title={user.name}
                >
                  <User size={15} className="text-[#FFE9B0]" />
                  <span className="hidden sm:inline font-medium max-w-[140px] truncate">
                    {user.name}
                  </span>
                </Link>

                <button
                  onClick={() => setShowLogoutModal(true)}
                  title="Sign Out"
                  className="text-[#D0C5AF]/70 hover:text-red-400 transition-colors p-2"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-3">
                <Link
                  to="/login"
                  className="text-[11px] sm:text-xs uppercase tracking-wider text-[#D0C5AF] hover:text-[#FFE9B0] px-2.5 sm:px-4 py-2 whitespace-nowrap"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="luxury-btn-gold !py-2 !px-3 sm:!px-4 text-[11px] sm:text-xs whitespace-nowrap"
                >
                  Create Account
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>
      {/* Logout Confirmation Modal */}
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
                className="bg-red-500/80 hover:bg-red-600 text-white px-5 py-2 rounded-sm text-xs font-semibold uppercase tracking-wider transition-colors"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
