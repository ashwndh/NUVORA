import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios";

const AuthContext = createContext();

// Create a broadcast channel for multi-tab communication in the same browser
const authChannel = new BroadcastChannel("nuvora_auth_channel");

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check from backend who is logged in based on the current page
  const checkAuth = async () => {
    try {
      const isAdminPath = window.location.pathname.startsWith("/admin");
      const endpoint = isAdminPath ? "/admin/check-auth" : "/users/profile";

      const response = await api.get(endpoint);
      if (response.data.success) {
        setUser(response.data.user);
      }
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAuth();

    // Listen for logout events from OTHER tabs in the same browser
    const handleBroadcast = (event) => {
      if (event.data?.type === "LOGOUT") {
        // If customer logged out in another tab, log out customer tabs only
        if (event.data.role === "user") {
          setUser((currentUser) => {
            if (currentUser?.role === "user") {
              return null;
            }
            return currentUser; // Admin tab ignores user logout!
          });
        }
      }
    };

    authChannel.addEventListener("message", handleBroadcast);
    return () => authChannel.removeEventListener("message", handleBroadcast);
  }, []);

  // Login function
  const login = async (userData) => {
    setUser(userData);
  };

  // Customer Logout
  const logout = async () => {
    try {
      await api.post("/auth/logout");
      setUser(null);

      // Notify other tabs in the same browser to log out!
      authChannel.postMessage({ type: "LOGOUT", role: "user" });
    } catch (error) {
      console.error("Logout error", error);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, setUser, loading, login, logout, checkAuth }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
