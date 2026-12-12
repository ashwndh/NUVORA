import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const VerifyOtp = () => {
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);

  // timer counter
  const [timer, setTimer] = useState(() => {
    const savedExpiry = localStorage.getItem("otp_timer_expiry");
    if (savedExpiry !== null) {
      if (savedExpiry === "0") return 0;
      const remainingSeconds = Math.ceil(
        (parseInt(savedExpiry, 10) - Date.now()) / 1000,
      );
      return remainingSeconds > 0 ? remainingSeconds : 0;
    }

    const newExpiry = Date.now() + 60 * 1000;
    localStorage.setItem("otp_timer_expiry", newExpiry.toString());
    return 60;
  });

  const [canResend, setCanResend] = useState(timer === 0);
  const [loading, setLoading] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

  // user data that passed from the register page
  const userData = location.state;

  useEffect(() => {
    if (!userData?.email) {
      navigate("/register");
    }
  }, [userData, navigate]);

  // ✅ 2.timer counter logic
  useEffect(() => {
    let interval;
    if (timer > 0) {
      setCanResend(false);
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            localStorage.setItem("otp_timer_expiry", "0");
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [timer]);
  // Automatically move the focus to the next input box when typing in each box.
  const handleChange = (element, index) => {
    if (isNaN(element.value)) return false;

    const newOtp = [...otp];
    newOtp[index] = element.value;
    setOtp(newOtp);

    // change the focus to the next input
    if (element.value !== "" && element.nextSibling) {
      element.nextSibling.focus();
    }
  };

  // When pressing Backspace, automatically move the focus back to the previous input box.
  const handleKeyDown = (e, index) => {
    if (e.key === "Backspace" && !otp[index] && e.target.previousSibling) {
      e.target.previousSibling.focus();
    }
  };

  // submit otp verification
  const handleVerify = async (e) => {
    e.preventDefault();
    const enteredOtp = otp.join("");

    if (enteredOtp.length < 6) {
      toast.error("enter the 6 digit otp");
      return;
    }

    setLoading(true);
    try {
      const response = await api.post("/auth/verify-otp", {
        ...userData,
        otp: enteredOtp,
      });

      if (response.data.success) {
        localStorage.removeItem("otp_timer_expiry");
        toast.success(response.data.message || "registration successful!");
        login(response.data.user);
        navigate("/");
      }
    } catch (error) {
      const msg = error.response?.data?.message || "wrong OTP ";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResend = async () => {
    if (!canResend) return;

    try {
      const response = await api.post("/auth/resend-otp", {
        email: userData.email,
        type: "signup",
      });
      if (response.data.success) {
        toast.success("send new OTP ");
        //set new 60 sec expiry time
        const newExpiry = Date.now() + 60 * 1000;
        localStorage.setItem("otp_timer_expiry", newExpiry.toString());

        setTimer(60);
        setCanResend(false);
        setOtp(["", "", "", "", "", ""]);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "OTP send failed");
    }
  };

  return (
    <div className="auth-page justify-between px-4">
      {" "}
      <div className="text-center z-10">
        <h2 className="text-3xl font-heading font-bold text-[#E5E2E1] tracking-[0.25em]">
          NUVORA
        </h2>
        <span className="text-[10px] uppercase tracking-[0.3em] text-[#D0C5AF]/70 block mt-1">
          HAUTE HORLOGERIE
        </span>
      </div>
      {/* OTP Card */}
      <div className="w-full max-w-[480px] mx-auto z-10">
        <div className="luxury-card text-center">
          <div className="luxury-card-bevel" />{" "}
          <h1 className="text-2xl sm:text-3xl font-heading font-medium text-[#E5E2E1] tracking-[0.05em] uppercase mb-2">
            VERIFY YOUR EMAIL
          </h1>
          <p className="text-xs text-[#D0C5AF]/80 mb-8">
            We have sent a 6-digit verification code to <br />
            <span className="text-[#FFE9B0] font-medium">
              {userData?.email}
            </span>
          </p>
          <form onSubmit={handleVerify}>
            {/* 6 OTP Input Boxes */}
            <div className="flex justify-center gap-2 sm:gap-3 mb-8">
              {otp.map((data, index) => (
                <input
                  key={index}
                  type="text"
                  maxLength="1"
                  value={data}
                  onChange={(e) => handleChange(e.target, index)}
                  onKeyDown={(e) => handleKeyDown(e, index)}
                  className="luxury-otp-box"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="luxury-btn-primary"
            >
              {loading ? "VERIFYING..." : "VERIFY & COMPLETE"}
            </button>
          </form>
          {/* Resend Timer */}
          <div className="mt-8 text-xs text-[#D0C5AF]/70">
            {timer > 0 ? (
              <p>
                Resend OTP in{" "}
                <span className="text-[#FFE9B0] font-semibold">{timer}s</span>
              </p>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                className="text-[#FFE9B0] hover:underline font-semibold uppercase tracking-wider"
              >
                RESEND OTP NOW
              </button>
            )}
          </div>
        </div>
      </div>
      <div className="text-center text-xs text-[#D0C5AF]/40 z-10">
        © 2026 NUVORA. All rights reserved.
      </div>
    </div>
  );
};

export default VerifyOtp;
