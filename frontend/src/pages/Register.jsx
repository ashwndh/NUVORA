import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import GoogleAuthButton from "../components/GoogleAuthButton";
import { useAuth } from "../context/AuthContext";
import { isValidIndianPhone } from "../utils/phoneValidator";

const Register = () => {
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    referralCode: (searchParams.get("ref") || "").toUpperCase(),
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      navigate(user.role === "admin" ? "/admin/dashboard" : "/", {
        replace: true,
      });
    }
  }, [user, navigate]);

  // Strict Input Validation
  const validate = () => {
    const newErrors = {};

    // 1. Full Name Validation (Min 3, Max 50 chars, letters only)
    const trimmedName = formData.name.trim();
    if (!trimmedName) {
      newErrors.name = "Full name is required";
    } else if (trimmedName.length < 3) {
      newErrors.name = "Name must be at least 3 characters";
    } else if (trimmedName.length > 30) {
      newErrors.name = "Name cannot exceed 30 characters";
    } else if (!/^[A-Za-z\s]+$/.test(trimmedName)) {
      newErrors.name = "Name can only contain letters";
    }

    // 2. Email Validation (Max 64 chars, valid format)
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

    // 3. Phone Number Validation
    const trimmedPhone = formData.phone.trim();
    if (!trimmedPhone) {
      newErrors.phone = "Phone number is required";
    } else if (!isValidIndianPhone(trimmedPhone)) {
      newErrors.phone = "Enter a valid 10-digit mobile number";
    }

    // 4. Strong Password Validation (6 to 32 characters)
    const pwd = formData.password;
    if (!pwd) {
      newErrors.password = "Password is required";
    } else if (pwd !== pwd.trim()) {
      newErrors.password = "Password cannot start or end with spaces";
    } else if (pwd.replace(/\s/g, "").length < 6) {
      newErrors.password =
        "Password must contain at least 6 characters (excluding spaces)";
    } else if (pwd.length > 32) {
      newErrors.password = "Password cannot exceed 32 characters";
    } else if (!/[A-Z]/.test(pwd)) {
      newErrors.password = "Must contain at least one uppercase letter (A-Z)";
    } else if (!/[a-z]/.test(pwd)) {
      newErrors.password = "Must contain at least one lowercase letter (a-z)";
    } else if (!/[0-9]/.test(pwd)) {
      newErrors.password = "Must contain at least one number (0-9)";
    } else if (!/[!@#$%^&*(),.?":{}|<>_\-]/.test(pwd)) {
      newErrors.password =
        "Must contain at least one special character (!@#$%^&*)";
    }

    // 5. Confirm Password Match
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = "Confirm your password";
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    let { name, value } = e.target;

    if (name === "phone") {
      const rawDigits = e.target.value.replace(/\D/g, "");
      if (rawDigits.length > 10) {
        setErrors((prev) => ({
          ...prev,
          phone: "Phone number cannot exceed 10 digits",
        }));
      } else {
        setErrors((prev) => ({ ...prev, phone: "" }));
      }
      value = rawDigits.slice(0, 10);
    }

    setFormData({ ...formData, [name]: value });

    if (name === "name" && value.length >= 30) {
      setErrors((prev) => ({ ...prev, name: "Maximum 30 characters reached" }));
    } else if (name === "email" && value.length >= 64) {
      setErrors((prev) => ({
        ...prev,
        email: "Maximum 64 characters reached",
      }));
    } else if (name === "password" && value.length >= 32) {
      setErrors((prev) => ({
        ...prev,
        password: "Maximum 32 characters reached",
      }));
    } else if (name === "confirmPassword" && value.length >= 32) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: "Maximum 32 characters reached",
      }));
    } else if (name !== "phone" && errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      // 1. request to send otp to branding
      const response = await api.post("/auth/send-otp", {
        email: formData.email,
      });
      if (response.data.success) {
        toast.success(response.data.message || "OTP send to your email");

        const newExpiry = Date.now() + 60 * 1000;
        localStorage.setItem("otp_timer_expiry", newExpiry.toString());

        navigate("/verify-otp", { state: { ...formData } });
      }
    } catch (error) {
      const msg = error.response?.data?.message || "OTP could not send";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page justify-between px-4">
      {/* Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#FFE9B0] opacity-[0.03] rounded-full blur-[120px] pointer-events-none" />

      {/* Brand Header */}
      <div className="text-center z-10">
        <Link to="/" className="inline-block group">
          <span className="text-2xl sm:text-3xl font-heading font-medium tracking-[0.25em] text-[#E5E2E1] group-hover:text-[#FFE9B0] transition-colors">
            NUVORA
          </span>
          <span className="text-[10px] uppercase tracking-[0.3em] text-[#D0C5AF]/70 block mt-1">
            HAUTE HORLOGERIE
          </span>
        </Link>
      </div>

      {/* Registration Card */}
      <div className="w-full max-w-[480px] mx-auto z-10 my-4">
        <div className="luxury-card">
          <div className="luxury-card-bevel" />

          <div className="text-center mb-8">
            <h1 className="auth-heading">CREATE ACCOUNT</h1>
            <p className="auth-subtitle">
              Join NUVORA for exclusive luxury collections.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div>
              <label className="luxury-label">FULL NAME *</label>
              <input
                type="text"
                name="name"
                maxLength={30}
                value={formData.name}
                onChange={handleChange}
                placeholder="John Doe"
                className={`luxury-input ${errors.name ? "luxury-input-error" : ""}`}
              />
              {errors.name && (
                <p className="luxury-error-text">{errors.name}</p>
              )}
            </div>

            {/* Email */}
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

            {/* Phone */}
            <div>
              <label className="luxury-label">PHONE NUMBER *</label>
              <input
                type="tel"
                name="phone"
                maxLength={11}
                value={formData.phone}
                onChange={handleChange}
                placeholder="9876543210"
                className={`luxury-input ${errors.phone ? "luxury-input-error" : ""}`}
              />
              {errors.phone && (
                <p className="luxury-error-text">{errors.phone}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="luxury-label">PASSWORD *</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  maxLength={32}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className={`luxury-input pr-10 ${errors.password ? "luxury-input-error" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0]"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="luxury-error-text">{errors.password}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="luxury-label">CONFIRM PASSWORD *</label>
              <input
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                maxLength={32}
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                className={`luxury-input ${errors.confirmPassword ? "luxury-input-error" : ""}`}
              />
              {errors.confirmPassword && (
                <p className="luxury-error-text">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Referral Code (Optional) */}
            <div>
              <label className="luxury-label">REFERRAL CODE (OPTIONAL)</label>
              <input
                type="text"
                name="referralCode"
                maxLength={20}
                value={formData.referralCode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    referralCode: e.target.value.toUpperCase(),
                  })
                }
                placeholder="e.g. NUV-A1B2C3 (Earn ₹500 after 1st order)"
                className="luxury-input font-mono uppercase"
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="luxury-btn-primary mt-6"
            >
              {loading ? "SENDING OTP..." : "CONTINUE WITH OTP"}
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

          {/* Sign In Link */}
          <div className="mt-8 text-center border-t border-[#30463B]/40 pt-6">
            <span className="text-xs text-[#D0C5AF]/70">
              Already have an account?{" "}
            </span>
            <Link to="/login" className="luxury-link-gold ml-1">
              SIGN IN
            </Link>
          </div>
        </div>
      </div>

      {/* Footer copyright */}
      <div className="text-center text-xs text-[#D0C5AF]/40 z-10 py-2">
        © 2026 NUVORA. All rights reserved.
      </div>
    </div>
  );
};

export default Register;
