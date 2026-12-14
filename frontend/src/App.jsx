import { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import toast, { Toaster, useToasterStore } from "react-hot-toast";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyOtp from "./pages/VerifyOtp";
import ForgotPassword from "./pages/ForgotPassword";
import Profile from "./pages/Profile";
import EditProfile from "./pages/EditProfile";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminRoute from "./components/AdminRoute";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminCategories from "./pages/admin/AdminCategories";
import AdminProducts from "./pages/admin/AdminProducts";
import AddProduct from "./pages/admin/AddProduct";
import EditProduct from "./pages/admin/EditProduct";
import Shop from "./pages/Shop";
import ProductDetails from "./pages/ProductDetails";
import Cart from "./pages/Cart";
import AdminBrands from "./pages/admin/AdminBrands";
import Wishlist from "./pages/Wishlist";
import NotFound from "./pages/NotFound";
import Checkout from "./pages/Checkout";
import OrderSuccess from "./pages/OrderSuccess";
import PaymentFailure from "./pages/PaymentFailure";
import Orders from "./pages/Orders";
import OrderDetails from "./pages/OrderDetails";
import AdminOrders from "./pages/admin/AdminOrders";
import AdminOrderDetails from "./pages/admin/AdminOrderDetails";
import AdminReturns from "./pages/admin/AdminReturns";
import AdminReturnDetails from "./pages/admin/AdminReturnDetails";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminCoupons from "./pages/admin/AdminCoupons";
import AdminSales from "./pages/admin/AdminSales";
import ReturnRequest from "./pages/ReturnRequest";
import WriteReview from "./pages/WriteReview";
import AdminReferrals from "./pages/admin/AdminReferrals";
import AdminSettings from "./pages/admin/AdminSettings";
import AdminReferralSettings from "./pages/admin/AdminReferralSettings";
import Footer from "./components/Footer";
import { Services, Terms, PrivacyPolicy, ContactUs } from "./pages/InfoPages";

const AdminUserSideBlocker = () => {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  if (!loading && user?.role === "admin" && !pathname.startsWith("/admin")) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return null;
};



const ToastLimiter = () => {
  const { toasts } = useToasterStore();
  useEffect(() => {
    toasts
      .filter((t) => t.visible)
      .filter((_, i) => i >= 1)
      .forEach((t) => toast.dismiss(t.id));
  }, [toasts]);
  return null;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <ToastLimiter />
        <Toaster
          position="top-center"
          reverseOrder={false}
          gutter={12}
          toastOptions={{
            duration: 3500,
            style: {
              background: "#161616",
              color: "#F5F0E8",
              border: "1px solid rgba(255, 233, 176, 0.25)",
              boxShadow:
                "0 20px 30px -10px rgba(0, 0, 0, 0.7), 0 0 1px 1px rgba(255, 233, 176, 0.1)",
              padding: "12px 20px",
              fontSize: "13px",
              fontWeight: 500,
              letterSpacing: "0.03em",
              borderRadius: "4px",
              backdropFilter: "blur(10px)",
            },
            success: {
              iconTheme: {
                primary: "#FFE9B0",
                secondary: "#161616",
              },
            },
            error: {
              iconTheme: {
                primary: "#EF4444",
                secondary: "#161616",
              },
              style: {
                border: "1px solid rgba(239, 68, 68, 0.3)",
              },
            },
          }}
        />

        <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
          <AdminUserSideBlocker />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:id" element={<ProductDetails />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-otp" element={<VerifyOtp />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/profile/edit" element={<EditProfile />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/order-success/:id" element={<OrderSuccess />} />
            <Route path="/payment-failed" element={<PaymentFailure />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/orders/:id" element={<OrderDetails />} />
            <Route path="/orders/:id/return" element={<ReturnRequest />} />
            <Route path="/review/:productId" element={<WriteReview />} />
            <Route path="/services" element={<Services />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/contact" element={<ContactUs />} />

            {/* Admin Routes */}
            <Route
              path="/admin/dashboard"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  {" "}
                  <AdminUsers />{" "}
                </AdminRoute>
              }
            />
            <Route
              path="/admin/categories"
              element={
                <AdminRoute>
                  {" "}
                  <AdminCategories />{" "}
                </AdminRoute>
              }
            />
            <Route
              path="/admin/brands"
              element={
                <AdminRoute>
                  <AdminBrands />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/products"
              element={
                <AdminRoute>
                  <AdminProducts />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/products/add"
              element={
                <AdminRoute>
                  <AddProduct />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/products/edit/:id"
              element={
                <AdminRoute>
                  <EditProduct />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/orders"
              element={
                <AdminRoute>
                  <AdminOrders />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/orders/:id"
              element={
                <AdminRoute>
                  <AdminOrderDetails />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/returns"
              element={
                <AdminRoute>
                  <AdminReturns />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/returns/:id"
              element={
                <AdminRoute>
                  <AdminReturnDetails />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/reviews"
              element={
                <AdminRoute>
                  <AdminReviews />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/coupons"
              element={
                <AdminRoute>
                  <AdminCoupons />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/sales"
              element={
                <AdminRoute>
                  <AdminSales />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/referrals"
              element={
                <AdminRoute>
                  <AdminReferrals />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/referrals/settings"
              element={
                <AdminRoute>
                  <AdminReferralSettings />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <AdminRoute>
                  <AdminSettings />
                </AdminRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
