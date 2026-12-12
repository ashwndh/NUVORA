import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Watch,
  FolderTree,
  ShoppingBag,
  RotateCcw,
  Users,
  Award,
  Star,
  BarChart3,
  Ticket,
  Gift,
  Settings,
  LogOut,
  AlertTriangle,
  Menu,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
const AdminLayout = ({ children }) => {
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const { user, setUser } = useAuth();

  const handleAdminLogout = async () => {
    try {
      await api.post("/admin/logout");
    } catch (e) {
      // ignore
    }
    setUser(null);
    setShowLogoutModal(false);
    toast.success("Admin signed out");
    navigate("/login", { replace: true });
  };

  // sidebar
  const menuItems = [
    {
      name: "Dashboard",
      path: "/admin/dashboard",
      icon: <LayoutDashboard size={18} />,
      enabled: true,
    },
    {
      name: "Products",
      path: "/admin/products",
      icon: <Watch size={18} />,
      enabled: true,
    },
    {
      name: "Categories",
      path: "/admin/categories",
      icon: <FolderTree size={18} />,
      enabled: true,
    },
    {
      name: "Orders",
      path: "/admin/orders",
      icon: <ShoppingBag size={18} />,
      enabled: true,
    },
    {
      name: "Returns",
      path: "/admin/returns",
      icon: <RotateCcw size={18} />,
      enabled: true,
    },
    {
      name: "Users",
      path: "/admin/users",
      icon: <Users size={18} />,
      enabled: true,
    }, // ACTIVE LINK
    {
      name: "Brands",
      path: "/admin/brands",
      icon: <Award size={18} />,
      enabled: true,
    },
    {
      name: "Reviews",
      path: "/admin/reviews",
      icon: <Star size={18} />,
      enabled: true,
    },
    {
      name: "Sales & Revenue",
      path: "/admin/sales",
      icon: <BarChart3 size={18} />,
      enabled: true,
    },
    {
      name: "Coupons",
      path: "/admin/coupons",
      icon: <Ticket size={18} />,
      enabled: true,
    },
    {
      name: "Referrals",
      path: "/admin/referrals",
      icon: <Gift size={18} />,
      enabled: true,
    },
    {
      name: "Settings",
      path: "/admin/settings",
      icon: <Settings size={18} />,
      enabled: true,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex font-sans">
      {/* Mobile Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 bg-black/70 z-40 lg:hidden backdrop-blur-sm"
        />
      )}

      {/* --- EXACT FIGMA SIDEBAR (280px width) --- */}
      <aside
        className={`fixed lg:sticky top-0 h-screen z-50 w-[280px] bg-[#141C18] border-r border-[#30463B]/60 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          mobileSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex-1 flex flex-col min-h-0">
          {/* Brand Header */}
          <div className="h-20 px-6 border-b border-[#30463B]/60 flex items-center justify-between shrink-0">
            <Link to="/admin/dashboard" className="flex flex-col">
              {" "}
              <span className="text-xl font-heading font-medium tracking-[0.25em] text-[#E5E2E1]">
                NUVORA
              </span>
              <span className="text-[9px] uppercase tracking-[0.3em] text-[#D0C5AF]/70">
                HAUTE HORLOGERIE
              </span>
            </Link>
            <button
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden text-[#D0C5AF]/60 hover:text-[#FFE9B0]"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation Links (Scrollable if screen is short) */}
          <nav className="p-3 space-y-1 overflow-y-auto flex-1 custom-scrollbar">
            {menuItems.map((item) => {
              const isActive =
                location.pathname === item.path ||
                location.pathname.startsWith(`${item.path}/`);
              if (item.enabled) {
                return (
                  <Link
                    key={item.name}
                    to={item.path}
                    onClick={() => setMobileSidebarOpen(false)}
                    className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-sm text-xs font-medium transition-all ${
                      isActive
                        ? "bg-[#FFE9B0] text-[#131313] font-semibold shadow-sm"
                        : "text-[#D0C5AF]/80 hover:text-[#FFE9B0] hover:bg-[#1C2822]"
                    }`}
                  >
                    {item.icon}
                    <span>{item.name}</span>
                  </Link>
                );
              }

              // Disabled items with "Soon" badge
              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between px-3.5 py-2 rounded-sm text-xs text-[#D0C5AF]/35 cursor-not-allowed select-none"
                >
                  <div className="flex items-center gap-3.5">
                    {item.icon}
                    <span>{item.name}</span>
                  </div>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom: Sign Out Action */}
        <div className="p-4 border-t border-[#30463B]/60 bg-[#101713] shrink-0">
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm border border-red-500/30 text-red-400 hover:text-red-300 hover:bg-red-500/10 text-xs uppercase tracking-wider font-medium transition-colors"
          >
            <LogOut size={16} /> LOG OUT
          </button>
        </div>
      </aside>

      {/* --- MAIN PAGE CONTENT --- */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="h-16 border-b border-[#30463B]/60 bg-[#141C18]/80 backdrop-blur-md px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-1.5 text-[#D0C5AF]/70 hover:text-[#FFE9B0]"
            >
              <Menu size={22} />
            </button>
            <span className="text-xs text-[#D0C5AF]/70 uppercase tracking-widest font-mono">
              Admin Portal
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#D0C5AF]/60 hidden sm:inline">
              Signed in as:{" "}
              <strong className="text-[#E5E2E1]">{user?.name}</strong>
            </span>
          </div>
        </header>

        {/* Content Body */}
        <main className="flex-1 p-6 sm:p-8 overflow-y-auto">{children}</main>
      </div>

      {/* Logout Confirmation Modal */}
      {showLogoutModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center mx-auto mb-4 border border-red-500/20">
              <AlertTriangle size={24} />
            </div>
            <h3 className="luxury-modal-title">Confirm Logout</h3>
            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              Are you sure you want to log out of the admin panel?
            </p>
            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="luxury-btn-outline"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAdminLogout}
                className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLayout;
