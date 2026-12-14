import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import GoogleAuthButton from "../components/GoogleAuthButton";

const Login = () => {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const { user, login } = useAuth();
  const navigate = useNavigate();

  // Redirect logged-in users away from the Login page.
  useEffect(() => {
    if (user) {
      if (user.role === "admin") {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/", { replace: true });
      }
    }
  }, [user, navigate]);

  // Input validation
  const validate = () => {
    const newErrors = {};

    const trimmedEmail = formData.email.trim();
    if (!trimmedEmail) {
      newErrors.email = "Email address is required";
    } else if (/\s/.test(formData.email)) {
      newErrors.email = "Email cannot contain spaces";
    } else if (trimmedEmail.length > 64) {
      newErrors.email = "Email cannot exceed 64 characters";
    } else if (
      !/^[a-zA-Z0-9][a-zA-Z0-9._%+-]*[a-zA-Z0-9]@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(
        trimmedEmail,
      ) ||
      trimmedEmail.split("@")[0].length < 3
    ) {
      newErrors.email = "Enter a valid email (at least 3 characters before @)";
    } else if (
      trimmedEmail.toLowerCase().endsWith("@gmail.com") &&
      (trimmedEmail.split("@")[0].length < 3 ||
        trimmedEmail.split("@")[0].length > 30)
    ) {
      newErrors.email = "Gmail address must have 3 to 30 characters before @";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password !== formData.password.trim()) {
      newErrors.password = "Password cannot start or end with spaces";
    } else if (formData.password.replace(/\s/g, "").length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    } else if (formData.password.length > 32) {
      newErrors.password = "Password cannot exceed 32 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });

    // Show instant warning message if limit is reached
    if (name === "email" && value.length >= 64) {
      setErrors((prev) => ({
        ...prev,
        email: "Maximum 64 characters reached",
      }));
    } else if (name === "password" && value.length >= 32) {
      setErrors((prev) => ({
        ...prev,
        password: "Maximum 32 characters reached",
      }));
    } else if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      const response = await api.post("/auth/login", formData);
      if (response.data.success) {
        toast.success(response.data.message || "login success");
        login(response.data.user);

        // if admin go to admin panel, if user go to home
        if (response.data.user.role === "admin") {
          navigate("/admin/dashboard", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      }
    } catch (error) {
      const msg = error.response?.data?.message || "login failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      {/* Background radial gradient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#1a3328]/30 rounded-full blur-[120px] pointer-events-none" />

      {/* Brand Header */}
      <div className="text-center mb-8 z-10">
        <Link to="/" className="inline-block group">
          <span className="text-2xl sm:text-3xl font-heading font-medium tracking-[0.25em] text-[#E5E2E1] group-hover:text-[#FFE9B0] transition-colors">
            NUVORA
          </span>
          <span className="text-[10px] uppercase tracking-[0.3em] text-[#D0C5AF]/70 block mt-1">
            HAUTE HORLOGERIE
          </span>
        </Link>
      </div>

      {/* Login Card */}
      <div className="w-full max-w-[480px] mx-auto z-10">
        <div className="luxury-card">
          <div className="luxury-card-bevel" />

          {/* Heading */}
          <div className="text-center mb-8">
            <h1 className="auth-heading">WELCOME BACK</h1>
            <p className="auth-subtitle">Sign in to your NUVORA account.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label className="luxury-label">EMAIL ADDRESS *</label>
              <input
                type="email"
                name="email"
                maxLength={64}
                value={formData.email}
                onChange={handleChange}
                placeholder="name@example.com"
                className={`luxury-input ${errors.email ? "luxury-input-error" : ""}`}
              />
              {errors.email && (
                <p className="luxury-error-text">{errors.email}</p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <div className="flex justify-between items-center mb-2">
                              <label className="luxury-label !mb-0">PASSWORD *</label>
                <Link
                  to="/forgot-password"
                  state={{ email: formData.email.trim() }}
                  className="luxury-link"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  maxLength={32}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={`luxury-input pr-12 ${errors.password ? "luxury-input-error" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0] transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && (
                <p className="luxury-error-text">{errors.password}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="luxury-btn-primary mt-8"
            >
              {loading ? "SIGNING IN..." : "SIGN IN"}
            </button>

            {/* OR Divider */}
            <div className="flex items-center my-6">
              <div className="auth-divider-line" />
              <span className="auth-divider-text">OR</span>
              <div className="auth-divider-line" />
            </div>

            {/* Google SSO Button */}
            <GoogleAuthButton text="CONTINUE WITH GOOGLE" />
          </form>

          {/* Create an account link */}
          <div className="mt-8 text-center border-t border-[#30463B]/40 pt-6">
            <span className="text-xs text-[#D0C5AF]/70">New to NUVORA? </span>
            <Link to="/register" className="luxury-link-gold ml-1">
              CREATE AN ACCOUNT
            </Link>
          </div>
        </div>
      </div>

      {/* Footer copyright */}
      <div className="text-center text-xs text-[#D0C5AF]/40 z-10 mt-8">
        © 2026 NUVORA. All rights reserved.
      </div>
    </div>
  );
};

export default Login;
