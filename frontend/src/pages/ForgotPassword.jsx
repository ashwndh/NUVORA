import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const ForgotPassword = () => {
  const [step, setStep] = useState(1); // 1 = Email, 2 = Verify OTP, 3 = New Password
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const { user } = useAuth(); // get current logged-in user
  const lockedEmail = user?.email || location.state?.email || "";

  // Lock email if logged in or passed from Sign In page
  useEffect(() => {
    if (lockedEmail) {
      setEmail(lockedEmail);
    }
  }, [lockedEmail]);

  // Timer countdown for Step 2
  useEffect(() => {
    let interval;
    if (step === 2 && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  // STEP 1: Send OTP to email
  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email) {
      toast.error("Email is required");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/forgot-password/send-otp", {
        email,
      });
      if (response.data.success) {
        toast.success(response.data.message || "OTP sent");
        setTimer(60);
        setCanResend(false);
        setStep(2); // Go to Step 2
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Email not found");
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (!canResend) return;
    try {
      const response = await api.post("/auth/forgot-password/send-otp", {
        email,
      });
      if (response.data.success) {
        toast.success("New recovery code sent to your email");
        setTimer(60);
        setCanResend(false);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to resend OTP");
    }
  };

  // STEP 2: Verify OTP
  const handleVerifyOtpOnly = async (e) => {
    e.preventDefault();
    if (!otp || otp.length < 6) {
      toast.error("Please enter the 6-digit OTP");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/forgot-password/verify-otp", {
        email,
        otp,
      });
      if (response.data.success) {
        toast.success("OTP verified! Please set your new password.");
        setStep(3); // Go to Step 3
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setLoading(false);
    }
  };

  // STEP 3: Reset Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || !confirmPassword) {
      toast.error("Please fill in both password fields");
      return;
    }

    if (newPassword !== newPassword.trim()) {
      toast.error("Password cannot start or end with spaces");
      return;
    }

    if (newPassword.replace(/\s/g, "").length < 6 || newPassword.length > 32) {
      toast.error(
        "Password must have at least 6 non-space characters and max 32 characters",
      );
      return;
    }
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{6,}$/;
    if (!passwordRegex.test(newPassword)) {
      toast.error(
        "Password must contain uppercase, lowercase, number, and a special character",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/forgot-password/verify-reset", {
        email,
        otp,
        newPassword,
      });

      if (response.data.success) {
        toast.success("Password changed successfully! Please sign in.");
        navigate("/login");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page justify-between px-4">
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

      {/* Recovery Card */}
      <div className="w-full max-w-[480px] mx-auto z-10 my-4">
        <div className="luxury-card">
          <div className="luxury-card-bevel" />

          <div className="text-center mb-8">
            <h1 className="auth-heading">
              {step === 1 && "FORGOT PASSWORD"}
              {step === 2 && "VERIFY CODE"}
              {step === 3 && "SET NEW PASSWORD"}
            </h1>
            <p className="auth-subtitle">
              {step === 1 &&
                "Enter your registered email to receive a recovery OTP."}
              {step === 2 && `Enter the 6-digit code sent to ${email}.`}
              {step === 3 && "Enter and confirm your new secure password."}
            </p>
          </div>

          {/* STEP 1: Email Form */}
          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-6">
              <div>
                <label className="luxury-label">
                  REGISTERED EMAIL ADDRESS *
                </label>
                              <input
                  type="email"
                  maxLength={64}
                  value={email}
                  disabled={Boolean(lockedEmail)} // Cannot change if logged in or passed from Sign In
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  className={`luxury-input ${
                    lockedEmail
                      ? "bg-[#1C1B1B]/50 text-[#FFE9B0] cursor-not-allowed border-[#4D4635]"
                      : ""
                  }`}
                />
                {lockedEmail && (
                  <span className="text-[10px] text-[#D0C5AF]/60 mt-1 block">
                    {user?.email
                      ? "Resetting password for currently logged-in account."
                      : "Resetting password for the email entered on Sign In."}
                  </span>
                )}
                
              </div>

              <button
                type="submit"
                disabled={loading}
                className="luxury-btn-primary mt-6"
              >
                {loading ? "SENDING RECOVERY OTP..." : "SEND RECOVERY CODE"}
              </button>
            </form>
          )}

          {/* STEP 2: Verify OTP Only */}
          {step === 2 && (
            <form onSubmit={handleVerifyOtpOnly} className="space-y-6">
              <div>
                <label className="luxury-label">6-DIGIT OTP CODE *</label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) =>
                    setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="123456"
                  required
                  className="luxury-input tracking-widest text-center text-lg font-bold"
                />

                <div className="flex justify-between items-center text-xs text-[#D0C5AF]/60 mt-2 px-1">
                  <span>Valid for 5 minutes</span>
                  {canResend ? (
                    <button
                      type="button"
                      onClick={handleResendOtp}
                      className="text-[#FFE9B0] hover:underline font-semibold"
                    >
                      Resend OTP
                    </button>
                  ) : (
                    <span>
                      Resend in{" "}
                      <span className="text-[#FFE9B0] font-mono font-medium">
                        {timer}s
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="luxury-btn-primary mt-6"
              >
                {loading ? "VERIFYING CODE..." : "VERIFY CODE"}
              </button>
            </form>
          )}

          {/* STEP 3: Set New Password Only (Appears only after Step 2 succeeds) */}
          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="luxury-label">NEW PASSWORD *</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    maxLength={32}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="luxury-input pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0]"
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="luxury-label">CONFIRM NEW PASSWORD *</label>
                <input
                  type={showPassword ? "text" : "password"}
                  maxLength={32}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="luxury-input"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="luxury-btn-primary mt-6"
              >
                {loading ? "RESETTING PASSWORD..." : "RESET PASSWORD"}
              </button>
            </form>
          )}

          {/* Dynamic Back Button based on whether user is logged in */}
          <div className="mt-8 text-center border-t border-[#30463B]/40 pt-6">
            <button
              type="button"
              onClick={() => navigate(user ? "/profile" : "/login")}
              className="inline-flex items-center gap-2 luxury-link text-xs uppercase tracking-wider cursor-pointer"
            >
              <ArrowLeft size={14} />{" "}
              {user ? "Back to Profile" : "Back to Sign In"}
            </button>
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

export default ForgotPassword;
