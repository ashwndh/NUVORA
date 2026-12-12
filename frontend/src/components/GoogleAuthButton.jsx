import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const GoogleAuthButton = ({ text = "Continue with Google" }) => {
  const [loading, setLoading] = useState(false);
  const googleBtnRef = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Real Google credential handler
  const handleCredentialResponse = async (response) => {
    try {
      setLoading(true);
      if (!response.credential) {
        throw new Error("No credential received from Google");
      }

      // Decode Google JWT payload
      const base64Url = response.credential.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join(""),
      );
      const googleUser = JSON.parse(jsonPayload);

      // Authenticate with backend
      const res = await api.post("/auth/google", {
        name: googleUser.name,
        email: googleUser.email,
        googleId: googleUser.sub,
        profileImage: googleUser.picture || "",
      });

      if (res.data.success) {
        toast.success(res.data.message || "Signed in with Google");
        login(res.data.user);
        if (res.data.user.role === "admin") {
          navigate("/admin/users", { replace: true });
        } else {
          navigate("/", { replace: true });
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Google sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!clientId) return;

    // Load Google Identity Services
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
        });

        // Automatically render Google's official button
        if (googleBtnRef.current) {
          window.google.accounts.id.renderButton(googleBtnRef.current, {
            theme: "filled_black",
            size: "large",
            width: googleBtnRef.current.offsetWidth || 380,
            text: "continue_with",
            shape: "rectangular",
          });
        }
      }
    };
    document.body.appendChild(script);

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [clientId]);

  const handleCustomClick = () => {
    if (!clientId) {
      toast.error("Please add VITE_GOOGLE_CLIENT_ID to frontend/.env");
      return;
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt();
    }
  };

  return (
    <div className="w-full">
      {/* Container for Official Google Button */}
      <div
        ref={googleBtnRef}
        className="w-full flex justify-center [&>div]:w-full"
      />

      {/* Luxury Fallback Button if script is loading or pending Client ID */}
      {(!clientId || loading) && (
        <button
          type="button"
          onClick={handleCustomClick}
          disabled={loading}
          className="w-full bg-[#1C1B1B] hover:bg-[#252525] border border-[#4D4635]/80 text-[#E5E2E1] font-semibold text-xs tracking-[0.12em] uppercase py-3.5 px-4 rounded-sm transition-all duration-200 flex items-center justify-center gap-3 shadow-sm hover:border-[#FFE9B0]/60 disabled:opacity-50"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>{loading ? "CONNECTING..." : text}</span>
        </button>
      )}
    </div>
  );
};

export default GoogleAuthButton;
