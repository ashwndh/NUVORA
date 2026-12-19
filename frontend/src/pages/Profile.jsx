import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Mail,
  Phone,
  MapPin,
  Plus,
  Edit2,
  Trash2,
  Key,
  Check,
  ArrowLeft,
  User,
  Package,
  LogOut,
  ChevronRight,
  Wallet,
  Copy,
  Gift,
  AlertCircle,
  Eye,
  EyeOff,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import { isValidIndianPhone } from "../utils/phoneValidator";

const Profile = () => {
  const { user, setUser, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab =
    tabParam === "addresses"
      ? "addresses"
      : tabParam === "wallet"
        ? "wallet"
        : tabParam === "referrals"
          ? "referrals"
          : "profile";
  const [profileData, setProfileData] = useState(user || null);
  const [loading, setLoading] = useState(!user);
  const [referralData, setReferralData] = useState(null);
  const [loadingReferrals, setLoadingReferrals] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const handleLogout = async () => {
    await logout();
    setShowLogoutModal(false);
    toast.success("Signed out successfully");
    navigate("/login", { replace: true });
  };
  useEffect(() => {
    if (activeTab !== "referrals" || !user) return;
    const fetchReferrals = async () => {
      try {
        setLoadingReferrals(true);
        const res = await api.get("/users/referrals");
        if (res.data?.success) {
          setReferralData(res.data);
        }
      } catch {
        toast.error("Failed to load referral tracking");
      } finally {
        setLoadingReferrals(false);
      }
    };
    fetchReferrals();
  }, [activeTab, user]);

  // Address Modal States
   // Address Modal States
   const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [savingAddress, setSavingAddress] = useState(false);
  const [deletingAddress, setDeletingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    fullName: "",
    phone: "",
    streetAddress: "",
    city: "",
    state: "",
    pincode: "",
    isDefault: false,
  });
  const [addressErrors, setAddressErrors] = useState({});
  const [cityOptions, setCityOptions] = useState([]);

  // Change Password Modal States
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [addressToDelete, setAddressToDelete] = useState(null);

  const navigate = useNavigate();

  // Fetch profile
  const fetchProfile = async () => {
    try {
      const response = await api.get("/users/profile");
      if (response.data.success) {
        setProfileData(response.data.user);
        setUser(response.data.user);
      }
    } catch (error) {
      toast.error("Failed to load profile");
      navigate("/login", { replace: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // ---------------- ADDRESS HANDLERS ----------------
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      fullName: "",
      phone: "",
      streetAddress: "",
      city: "",
      state: "",
      pincode: "",
      isDefault: false,
    });
    setAddressErrors({});
    setShowAddressModal(true);
  };

  const handleOpenEditAddress = (addr) => {
    setEditingAddressId(addr._id);
    setAddressForm({
      fullName: addr.fullName,
      phone: addr.phone,
      streetAddress: addr.streetAddress,
      city: addr.city,
      state: addr.state,
      pincode: addr.pincode,
      isDefault: addr.isDefault,
    });
    setAddressErrors({});
    setShowAddressModal(true);
  };

  // Real-time input handling & character limits (Same as Register page)
  const handleAddressInputChange = (e) => {
    let { name, value } = e.target;

    if (name === "phone") {
      const rawDigits = e.target.value.replace(/\D/g, "");
      if (rawDigits.length > 10) {
        setAddressErrors((prev) => ({
          ...prev,
          phone: "Phone number cannot exceed 10 digits",
        }));
      } else {
        setAddressErrors((prev) => ({ ...prev, phone: "" }));
      }
      value = rawDigits.slice(0, 10);
    }

    setAddressForm((prev) => ({ ...prev, [name]: value }));

    // Instant warning when character limit reached
    if (name === "fullName" && value.length >= 30) {
      setAddressErrors((prev) => ({
        ...prev,
        fullName: "Maximum 30 characters reached",
      }));
    } else if (name === "streetAddress" && value.length >= 100) {
      setAddressErrors((prev) => ({
        ...prev,
        streetAddress: "Maximum 100 characters reached",
      }));
    } else if (name === "city" && value.length >= 30) {
      setAddressErrors((prev) => ({
        ...prev,
        city: "Maximum 30 characters reached",
      }));
    } else if (name === "state" && value.length >= 30) {
      setAddressErrors((prev) => ({
        ...prev,
        state: "Maximum 30 characters reached",
      }));
    } else if (name !== "phone" && addressErrors[name]) {
      setAddressErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // Pincode change with Indian Postal API auto-lookup
  const handlePincodeChange = async (e) => {
    const rawVal = e.target.value.replace(/\D/g, "").slice(0, 6);
    setAddressForm((prev) => ({ ...prev, pincode: rawVal }));

    if (rawVal.length >= 6) {
      setAddressErrors((prev) => ({
        ...prev,
        pincode: "Maximum 6 digits reached",
      }));
    } else if (addressErrors.pincode) {
      setAddressErrors((prev) => ({ ...prev, pincode: "" }));
    }

    // When 6 digits entered, auto-fetch city & state
    if (rawVal.length === 6) {
      if (!/^[1-9][0-9]{5}$/.test(rawVal)) {
        setAddressErrors((prev) => ({
          ...prev,
          pincode: "Enter a valid 6-digit postal pincode",
        }));
        return;
      }
      try {
        const res = await fetch(
          `https://api.postalpincode.in/pincode/${rawVal}`,
        );
        const data = await res.json();
        if (
          data &&
          data[0]?.Status === "Success" &&
          data[0].PostOffice?.length > 0
        ) {
          const postOffice = data[0].PostOffice[0];
          const options = [
            ...new Set(
              data[0].PostOffice.flatMap((po) => [
                po.Name,
                po.Block,
                po.District,
              ])
                .filter(Boolean)
                .map((s) => s.trim()),
            ),
          ];
          setCityOptions(options);
          setAddressForm((prev) => ({
            ...prev,
            city:
              options[0] || postOffice.District || postOffice.Name || prev.city,
            state: postOffice.State || prev.state,
          }));
          setAddressErrors((prev) => ({
            ...prev,
            pincode: "",
            city: "",
            state: "",
          }));
          toast.success(
            `Location detected: ${options[0] || postOffice.District}, ${postOffice.State}`,
          );
        } else {
          setCityOptions([]);
          setAddressErrors((prev) => ({
            ...prev,
            pincode: "Invalid Pincode: location not found",
          }));
        }
      } catch (err) {
        setCityOptions([]);
        console.error("Pincode fetch error:", err);
      }
    } else {
      setCityOptions([]);
    }
  };

  // Strict Validation Function matching Register rules
  const validateAddressForm = () => {
    const errs = {};
    const { fullName, phone, streetAddress, city, state, pincode } =
      addressForm;

    // 1. Full Name: 3-30 chars, letters & spaces only
    const trimmedName = (fullName || "").trim();
    if (!trimmedName) {
      errs.fullName = "Full name is required";
    } else if (trimmedName.length < 3) {
      errs.fullName = "Name must be at least 3 characters";
    } else if (trimmedName.length > 30) {
      errs.fullName = "Name cannot exceed 30 characters";
    } else if (!/^[A-Za-z\s]+$/.test(trimmedName)) {
      errs.fullName = "Name can only contain letters";
    }

    // 2. Phone Number: 10 digits starting with 6-9
    const trimmedPhone = (phone || "").trim();
    if (!trimmedPhone) {
      errs.phone = "Phone number is required";
    } else if (!isValidIndianPhone(trimmedPhone)) {
      errs.phone = "Enter a valid 10-digit mobile number (starts with 6-9)";
    }

    // 3. Street Address: 5-100 characters
    const trimmedStreet = (streetAddress || "").trim();
    if (!trimmedStreet) {
      errs.streetAddress = "Street address is required";
    } else if (trimmedStreet.length < 5) {
      errs.streetAddress = "Address must be at least 5 characters";
    } else if (trimmedStreet.length > 100) {
      errs.streetAddress = "Address cannot exceed 100 characters";
    }

    // 4. City: 2-30 characters, letters only
    const trimmedCity = (city || "").trim();
    if (!trimmedCity) {
      errs.city = "City is required";
    } else if (trimmedCity.length < 2) {
      errs.city = "City must be at least 2 characters";
    } else if (trimmedCity.length > 30) {
      errs.city = "City cannot exceed 30 characters";
    } else if (!/^[A-Za-z\s]+$/.test(trimmedCity)) {
      errs.city = "City can only contain letters";
    }

    // 5. State: 2-30 characters, letters only
    const trimmedState = (state || "").trim();
    if (!trimmedState) {
      errs.state = "State is required";
    } else if (trimmedState.length < 2) {
      errs.state = "State must be at least 2 characters";
    } else if (trimmedState.length > 30) {
      errs.state = "State cannot exceed 30 characters";
    } else if (!/^[A-Za-z\s]+$/.test(trimmedState)) {
      errs.state = "State can only contain letters";
    }

    // 6. Pincode: exactly 6 digits
    const trimmedPin = (pincode || "").trim();
    if (!trimmedPin) {
      errs.pincode = "Pincode is required";
    } else if (!/^[1-9][0-9]{5}$/.test(trimmedPin)) {
      errs.pincode = "Enter a valid 6-digit postal pincode";
    }

    setAddressErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (savingAddress) return;
    if (!validateAddressForm()) return; // Stop if validation fails

    setSavingAddress(true);
    try {
      if (editingAddressId) {
        const response = await api.put(
          `/users/address/${editingAddressId}`,
          addressForm,
        );
        toast.success(response.data.message || "Address updated successfully", {
          id: "address-toast",
        });
      } else {
        const response = await api.post("/users/address", addressForm);
        toast.success(
          response.data.message || "New address added successfully",
          { id: "address-toast" },
        );
      }
      setShowAddressModal(false);
      setAddressErrors({});
      fetchProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save address", {
        id: "address-toast",
      });
    } finally {
      setSavingAddress(false);
    }
  };

   const handleConfirmDeleteAddress = async () => {
    if (!addressToDelete || deletingAddress) return;
    setDeletingAddress(true);
    try {
      const response = await api.delete(`/users/address/${addressToDelete}`);
      toast.success(response.data.message || "Address deleted successfully", {
        id: "address-toast",
      });
      setAddressToDelete(null);
      fetchProfile();
    } catch (error) {
      toast.error("Failed to delete address", { id: "address-toast" });
    } finally {
      setDeletingAddress(false);
    }
  };

  // ---------------- CHANGE PASSWORD HANDLER ----------------
  // Real-time typing validation & disallow same password check
  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    const updatedForm = { ...passwordForm, [name]: value };
    setPasswordForm(updatedForm);

    // 1. Length limit check (32 chars)
    if (value.length >= 32) {
      setPasswordErrors((prev) => ({
        ...prev,
        [name]: "Maximum 32 characters reached",
      }));
      return;
    }

    // 2. Real-time check: Disallow current password as new password
    if (name === "newPassword") {
      if (
        updatedForm.currentPassword &&
        value &&
        value === updatedForm.currentPassword
      ) {
        setPasswordErrors((prev) => ({
          ...prev,
          newPassword: "New password cannot be the same as current password",
        }));
        return;
      } else if (
        passwordErrors.newPassword ===
        "New password cannot be the same as current password"
      ) {
        setPasswordErrors((prev) => ({ ...prev, newPassword: "" }));
      }
    } else if (name === "currentPassword") {
      if (
        updatedForm.newPassword &&
        value &&
        value === updatedForm.newPassword
      ) {
        setPasswordErrors((prev) => ({
          ...prev,
          newPassword: "New password cannot be the same as current password",
        }));
        return;
      } else if (
        passwordErrors.newPassword ===
        "New password cannot be the same as current password"
      ) {
        setPasswordErrors((prev) => ({ ...prev, newPassword: "" }));
      }
    }

    // Clear field-specific error when user types
    if (passwordErrors[name]) {
      setPasswordErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validatePasswordForm = () => {
    const errs = {};
    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    // 1. Current Password
    if (!currentPassword) {
      errs.currentPassword = "Current password is required";
    }

    // 2. New Password Checks
    if (!newPassword) {
      errs.newPassword = "New password is required";
    } else if (currentPassword && currentPassword === newPassword) {
      // Disallow setting the same password
      errs.newPassword = "New password cannot be the same as current password";
    } else if (newPassword !== newPassword.trim()) {
      errs.newPassword = "Password cannot start or end with spaces";
    } else if (newPassword.replace(/\s/g, "").length < 6) {
      errs.newPassword =
        "Password must contain at least 6 characters (excluding spaces)";
    } else if (newPassword.length > 32) {
      errs.newPassword = "Password cannot exceed 32 characters";
    } else if (!/[A-Z]/.test(newPassword)) {
      errs.newPassword = "Must contain at least one uppercase letter (A-Z)";
    } else if (!/[a-z]/.test(newPassword)) {
      errs.newPassword = "Must contain at least one lowercase letter (a-z)";
    } else if (!/[0-9]/.test(newPassword)) {
      errs.newPassword = "Must contain at least one number (0-9)";
    } else if (!/[!@#$%^&*(),.?":{}|<>_\-]/.test(newPassword)) {
      errs.newPassword =
        "Must contain at least one special character (!@#$%^&*)";
    }

    // 3. Confirm Password Match
    if (!confirmPassword) {
      errs.confirmPassword = "Confirm your new password";
    } else if (newPassword !== confirmPassword) {
      errs.confirmPassword = "Passwords do not match";
    }

    setPasswordErrors(errs);

    if (
      errs.newPassword === "New password cannot be the same as current password"
    ) {
      toast.error("New password cannot be the same as current password");
    }

    return Object.keys(errs).length === 0;
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!validatePasswordForm()) return;

    try {
      const response = await api.put("/users/change-password", {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success(response.data.message || "Password changed successfully");
      setShowPasswordModal(false);
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setPasswordErrors({});
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to change password");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B1713] flex items-center justify-center text-[#D0C5AF]">
        Loading...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      {/* Breadcrumbs */}
      <div className="border-b border-[#30463B]/40 bg-[#121E19]/40 py-4 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-[11px] text-[#D0C5AF]/70 uppercase tracking-wider">
          <Link to="/" className="hover:text-[#FFE9B0]">
            Home
          </Link>
          <ChevronRight size={12} className="text-gray-500" />
          {activeTab === "addresses" ? (
            <>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="hover:text-[#FFE9B0] uppercase cursor-pointer"
              >
                My Account
              </button>
              <ChevronRight size={12} className="text-gray-500" />
              <span className="text-[#FFE9B0] font-medium">
                Saved Addresses
              </span>
            </>
          ) : (
            <span className="text-[#FFE9B0] font-medium">My Account</span>
          )}
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-10 flex-1 w-full">
        {/* Page Title */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 border-b border-[#30463B]/50 pb-6">
          <div>
            <h1 className="text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
              {activeTab === "addresses"
                ? "SAVED ADDRESSES"
                : activeTab === "wallet"
                  ? "MY WALLET"
                  : "MY ACCOUNT"}
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              {activeTab === "addresses"
                ? "Manage your delivery addresses."
                : activeTab === "wallet"
                  ? "View your NUVORA Wallet balance and transaction history."
                  : "Manage your personal information, security, and addresses."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-[#FFE9B0]/15 hover:bg-[#FFE9B0] text-[#FFE9B0] hover:text-[#0B1713] border border-[#FFE9B0]/50 text-xs font-semibold uppercase tracking-wider transition-all"
            >
              <ArrowLeft size={14} />
              <span>Continue Shopping</span>
            </Link>
            {activeTab === "profile" && (
              <>
                {profileData?.hasPassword && (
                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className="luxury-btn-outline"
                  >
                    <Key size={14} /> Change Password
                  </button>
                )}

                <Link to="/profile/edit" className="luxury-btn-gold">
                  <Edit2 size={14} /> Edit Profile
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* LEFT ACCOUNT SIDEBAR */}
          <aside className="lg:col-span-3">
            <div className="luxury-panel p-4 space-y-1">
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                  activeTab === "profile"
                    ? "bg-[#172A21]/70 text-[#FFE9B0] border-l-2 border-[#FFE9B0] font-semibold"
                    : "text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0]"
                }`}
              >
                <User size={15} /> Profile
              </button>
              <Link
                to="/orders"
                className="flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0] transition-colors"
              >
                <Package size={15} /> My Orders
              </Link>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: "addresses" })}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                  activeTab === "addresses"
                    ? "bg-[#172A21]/70 text-[#FFE9B0] border-l-2 border-[#FFE9B0] font-semibold"
                    : "text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0]"
                }`}
              >
                <MapPin size={15} /> Saved Addresses
              </button>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: "wallet" })}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                  activeTab === "wallet"
                    ? "bg-[#172A21]/70 text-[#FFE9B0] border-l-2 border-[#FFE9B0] font-semibold"
                    : "text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0]"
                }`}
              >
                <Wallet size={15} /> My Wallet
              </button>
              <button
                type="button"
                onClick={() => setSearchParams({ tab: "referrals" })}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider transition-colors cursor-pointer ${
                  activeTab === "referrals"
                    ? "bg-[#172A21]/70 text-[#FFE9B0] border-l-2 border-[#FFE9B0] font-semibold"
                    : "text-[#D0C5AF]/80 hover:bg-[#172A21]/40 hover:text-[#FFE9B0]"
                }`}
              >
                <Gift size={15} /> Referrals
              </button>

              <div className="pt-2 mt-2 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(true)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-sm text-xs uppercase tracking-wider text-red-400/80 hover:bg-red-950/30 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            </div>
          </aside>

          {/* RIGHT CONTENT */}
          <div className="lg:col-span-9 space-y-6">
            {/* Left Column: Personal Info Card */}
            {activeTab === "profile" && (
              <div className="luxury-panel relative h-fit">
                <div className="flex items-center gap-4 mb-6 pb-6 border-b border-[#30463B]/40">
                  <div className="w-16 h-16 rounded-full bg-[#1C1B1B] border border-[#FFE9B0]/30 flex items-center justify-center text-[#FFE9B0] text-2xl font-bold font-heading overflow-hidden">
                    {profileData?.profileImage ? (
                      <img
                        src={profileData.profileImage}
                        alt={profileData.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      profileData?.name?.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-heading font-semibold text-[#E5E2E1]">
                      {profileData?.name}
                    </h3>
                    <span className="text-[11px] uppercase tracking-wider text-[#FFE9B0] bg-[#FFE9B0]/10 px-2 py-0.5 rounded-sm inline-block mt-1">
                      {profileData?.role}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 text-xs">
                  <div>
                    <span className="text-[#D0C5AF]/60 block mb-1">
                      EMAIL ADDRESS
                    </span>
                    <span className="text-[#E5E2E1] font-medium flex items-center gap-2">
                      <Mail size={14} className="text-[#FFE9B0]" />{" "}
                      {profileData?.email}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#D0C5AF]/60 block mb-1">
                      PHONE NUMBER
                    </span>
                    <span className="text-[#E5E2E1] font-medium flex items-center gap-2">
                      <Phone size={14} className="text-[#FFE9B0]" />{" "}
                      {profileData?.phone || "Not provided"}
                    </span>
                  </div>
                </div>

                {/* Referral Invite Card */}
                {profileData?.referralCode && (
                  <div className="mt-6 pt-6 border-t border-[#30463B]/40 space-y-3">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-[#FFE9B0] font-semibold">
                      <Gift size={15} /> Invite &amp; Earn ₹500
                    </div>
                    <p className="text-[11px] text-[#D0C5AF]/70 leading-relaxed">
                      Share your referral code or invite link. Both you and your
                      friend receive{" "}
                      <strong className="text-white">₹500</strong> in your
                      NUVORA Wallet once their first order is delivered and the
                      24-hour return window completes.
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="px-3 py-2 rounded-sm bg-[#121C18] border border-[#30463B] font-mono text-xs text-[#FFE9B0] tracking-widest">
                        {profileData.referralCode}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(
                            profileData.referralCode,
                          );
                          toast.success("Referral code copied!");
                        }}
                        className="luxury-btn-outline !py-2 !px-3 text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy size={12} /> Copy Code
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/register?ref=${profileData.referralCode}`;
                          navigator.clipboard.writeText(url);
                          toast.success("Referral link copied!");
                        }}
                        className="luxury-btn-gold !py-2 !px-3 text-[11px] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy size={12} /> Copy Invite Link
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Wallet Tab */}
            {activeTab === "wallet" && (
              <div className="space-y-6">
                <div className="luxury-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-[0.2em] text-[#D4AF37] font-semibold block mb-1">
                      Available Balance
                    </span>
                    <p className="text-3xl font-bold text-[#FFE9B0] font-mono">
                      ₹
                      {(profileData?.walletBalance || 0).toLocaleString(
                        "en-IN",
                      )}
                    </p>
                  </div>
                  <Link
                    to="/shop"
                    className="luxury-btn-gold !py-2.5 !px-5 text-xs self-start sm:self-auto"
                  >
                    Shop Using Wallet
                  </Link>
                </div>

                <div className="luxury-panel space-y-4">
                  <h2 className="text-sm font-heading font-semibold uppercase tracking-wider text-white pb-3 border-b border-[#30463B]/40">
                    Transaction History
                  </h2>
                  {!profileData?.walletTransactions ||
                  profileData.walletTransactions.length === 0 ? (
                    <p className="text-xs text-[#D0C5AF]/50 italic py-6 text-center">
                      No wallet transactions yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {[...profileData.walletTransactions]
                        .reverse()
                        .map((tx, idx) => (
                          <div
                            key={tx._id || idx}
                            className="flex items-center justify-between gap-4 p-3.5 rounded-sm bg-[#121C18] border border-[#30463B]/40 text-xs"
                          >
                            <div>
                              <p className="text-white font-medium">
                                {tx.description ||
                                  (tx.type === "credit"
                                    ? "Wallet Credit"
                                    : "Wallet Debit")}
                              </p>
                              <p className="text-[10px] text-[#D0C5AF]/50 mt-0.5">
                                {new Date(tx.createdAt).toLocaleString(
                                  "en-IN",
                                  {
                                    dateStyle: "medium",
                                    timeStyle: "short",
                                  },
                                )}
                              </p>
                            </div>
                            <span
                              className={`font-mono font-bold text-sm shrink-0 ${
                                tx.type === "credit"
                                  ? "text-emerald-400"
                                  : "text-red-400"
                              }`}
                            >
                              {tx.type === "credit" ? "+" : "-"} ₹
                              {tx.amount?.toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Referrals Tracking & History */}
            {activeTab === "referrals" && (
              <div className="space-y-6">
                {referralData?.myReferralBonus && (
                  <div className="luxury-panel p-4 border-[#D4AF37]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[#FFE9B0] uppercase tracking-wider">
                        Welcome Referral Bonus (Invited by{" "}
                        {referralData.myReferralBonus.invitedBy})
                      </p>
                      <p className="text-[11px] text-[#D0C5AF]/75 mt-1">
                        {referralData.myReferralBonus.status === "Completed"
                          ? `₹${referralData.myReferralBonus.amount} has been credited to your NUVORA Wallet.`
                          : `Complete your 1st delivered order and 24-hour return window to unlock ₹${referralData.myReferralBonus.amount}.`}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold self-start sm:self-center ${
                        referralData.myReferralBonus.status === "Completed"
                          ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                          : "bg-amber-500/10 text-[#FFE9B0] border border-amber-500/30"
                      }`}
                    >
                      {referralData.myReferralBonus.status}
                    </span>
                  </div>
                )}

                {/* Share Code & Invite Link */}
                <div className="luxury-panel space-y-4">
                  <div className="flex items-center gap-2.5 pb-4 border-b border-[#30463B]/40">
                    <Gift className="text-[#FFE9B0]" size={20} />
                    <div>
                      <h2 className="text-lg font-heading font-semibold text-[#E5E2E1] uppercase tracking-wider">
                        Referral Program
                      </h2>
                      <p className="text-xs text-[#D0C5AF]/70">
                        Earn ₹
                        {referralData?.rewardsConfig?.referrerReward ?? 500} in
                        your wallet for each friend who completes their 1st
                        delivered order (after 24h return window).
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 rounded-sm bg-[#0B1713] border border-[#30463B]/60 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60 block">
                          Your Referral Code
                        </span>
                        <span className="text-base font-mono font-bold text-[#FFE9B0] tracking-wider">
                          {referralData?.referralCode ||
                            profileData?.referralCode ||
                            "N/A"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const code =
                            referralData?.referralCode ||
                            profileData?.referralCode;
                          if (code) {
                            navigator.clipboard.writeText(code);
                            toast.success("Referral code copied");
                          }
                        }}
                        className="luxury-btn-outline text-xs px-3 py-1.5 flex items-center gap-1.5"
                      >
                        <Copy size={13} /> Copy
                      </button>
                    </div>

                    <div className="p-4 rounded-sm bg-[#0B1713] border border-[#30463B]/60 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60 block">
                          Invite Link
                        </span>
                        <span className="text-xs text-[#E5E2E1] truncate block">
                          {`${window.location.origin}/register?ref=${referralData?.referralCode || profileData?.referralCode || ""}`}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const code =
                            referralData?.referralCode ||
                            profileData?.referralCode ||
                            "";
                          navigator.clipboard.writeText(
                            `${window.location.origin}/register?ref=${code}`,
                          );
                          toast.success("Invite link copied");
                        }}
                        className="luxury-btn-gold text-xs px-3 py-1.5 flex items-center gap-1.5 shrink-0 font-semibold"
                      >
                        <Copy size={13} /> Copy Link
                      </button>
                    </div>
                  </div>
                </div>

                {/* Referral KPI Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="luxury-panel p-4">
                    <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
                      Total Invited
                    </span>
                    <p className="text-2xl font-heading font-semibold text-[#E5E2E1] mt-2">
                      {loadingReferrals
                        ? "..."
                        : (referralData?.stats?.totalInvited ?? 0)}
                    </p>
                  </div>
                  <div className="luxury-panel p-4">
                    <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
                      Completed
                    </span>
                    <p className="text-2xl font-heading font-semibold text-emerald-400 mt-2">
                      {loadingReferrals
                        ? "..."
                        : (referralData?.stats?.successfulReferrals ?? 0)}
                    </p>
                  </div>
                  <div className="luxury-panel p-4">
                    <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
                      Pending
                    </span>
                    <p className="text-2xl font-heading font-semibold text-[#FFE9B0] mt-2">
                      {loadingReferrals
                        ? "..."
                        : (referralData?.stats?.pendingReferrals ?? 0)}
                    </p>
                  </div>
                  <div className="luxury-panel p-4">
                    <span className="text-[10px] uppercase tracking-widest text-[#D0C5AF]/60">
                      Total Earned
                    </span>
                    <p className="text-2xl font-heading font-semibold text-[#FFE9B0] mt-2">
                      {loadingReferrals
                        ? "..."
                        : `₹${Number(referralData?.stats?.totalEarned || 0).toLocaleString("en-IN")}`}
                    </p>
                  </div>
                </div>

                {/* Referral History Table */}
                <div className="luxury-panel">
                  <h3 className="text-sm font-heading font-semibold text-[#FFE9B0] uppercase tracking-wider pb-3 mb-4 border-b border-[#30463B]/40">
                    Referral History
                  </h3>
                  {loadingReferrals ? (
                    <p className="text-xs text-[#D0C5AF]/60 py-6 text-center">
                      Loading referral history...
                    </p>
                  ) : !referralData?.history?.length ? (
                    <p className="text-xs text-[#D0C5AF]/60 py-8 text-center">
                      You haven't referred anyone yet. Share your code or invite
                      link above to start earning!
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#30463B]/50 text-[#D0C5AF]/60 uppercase tracking-wider text-[10px]">
                            <th className="py-2.5 px-2">Friend</th>
                            <th className="py-2.5 px-2">Joined Date</th>
                            <th className="py-2.5 px-2">Status</th>
                            <th className="py-2.5 px-2 text-right">Reward</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#30463B]/30">
                          {referralData.history.map((item) => (
                            <tr key={item._id}>
                              <td className="py-3 px-2 text-[#E5E2E1] font-medium">
                                {item.name}
                              </td>
                              <td className="py-3 px-2 text-[#D0C5AF]/70">
                                {new Date(item.createdAt).toLocaleDateString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                  },
                                )}
                              </td>
                              <td className="py-3 px-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                    item.status === "Completed"
                                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                                      : "bg-amber-500/10 text-[#FFE9B0] border border-amber-500/30"
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </td>
                              <td className="py-3 px-2 text-right font-semibold text-[#FFE9B0]">
                                ₹
                                {Number(item.reward || 0).toLocaleString(
                                  "en-IN",
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Address Management */}
            {activeTab === "addresses" && (
              <div id="saved-addresses" className="space-y-6">
                <div className="luxury-panel">
                  <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#30463B]/40">
                    <div className="flex items-center gap-2.5">
                      <MapPin className="text-[#FFE9B0]" size={20} />
                      <h2 className="text-lg font-heading font-semibold text-[#E5E2E1] uppercase tracking-wider">
                        SAVED ADDRESSES
                      </h2>
                    </div>
                    <button
                      onClick={handleOpenAddAddress}
                      className="luxury-btn-accent"
                    >
                      <Plus size={14} /> Add New Address
                    </button>
                  </div>

                  {profileData?.addresses?.length === 0 ? (
                    <div className="text-center py-12 text-[#D0C5AF]/60 text-xs">
                      No addresses saved yet. Click "Add New Address" above.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {profileData?.addresses?.map((addr) => (
                        <div
                          key={addr._id}
                          className={`p-5 rounded-sm border relative flex flex-col justify-between ${
                            addr.isDefault
                              ? "border-[#FFE9B0]/60 bg-[#1C1B1B]"
                              : "border-[#30463B]/50 bg-[#131313]"
                          }`}
                        >
                          {addr.isDefault && (
                            <span className="absolute top-3 right-3 text-[10px] uppercase font-bold tracking-wider bg-[#FFE9B0] text-[#131313] px-2 py-0.5 rounded-sm flex items-center gap-1">
                              <Check size={10} /> Default
                            </span>
                          )}
                          <div className="mb-4">
                            <h4 className="font-semibold text-sm text-[#E5E2E1] mb-1">
                              {addr.fullName}
                            </h4>
                            <p className="text-xs text-[#D0C5AF]/80 leading-relaxed">
                              {addr.streetAddress},<br />
                              {addr.city}, {addr.state} - {addr.pincode}
                            </p>
                            <p className="text-xs text-[#D0C5AF]/60 mt-2">
                              Phone:{" "}
                              <span className="text-[#E5E2E1]">
                                {addr.phone}
                              </span>
                            </p>
                          </div>
                          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#30463B]/30 text-xs">
                            <button
                              onClick={() => handleOpenEditAddress(addr)}
                              className="text-[#D0C5AF] hover:text-[#FFE9B0] flex items-center gap-1"
                            >
                              <Edit2 size={12} /> Edit
                            </button>
                            <button
                              onClick={() => setAddressToDelete(addr._id)}
                              className="text-red-400/80 hover:text-red-400 flex items-center gap-1"
                            >
                              <Trash2 size={12} /> Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* --- ADD / EDIT ADDRESS MODAL --- */}
      {showAddressModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box">
            <h3 className="luxury-modal-title">
              {editingAddressId ? "EDIT ADDRESS" : "ADD NEW ADDRESS"}
            </h3>

            <form onSubmit={handleSaveAddress} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Full Name */}
                <div>
                  <label className="luxury-label-sm">Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    maxLength={30}
                    value={addressForm.fullName}
                    onChange={handleAddressInputChange}
                    placeholder="enter full name"
                    className={`luxury-input-sm ${addressErrors.fullName ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.fullName && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.fullName}
                    </p>
                  )}
                </div>

                {/* Phone */}
                <div>
                  <label className="luxury-label-sm">Phone Number *</label>
                  <input
                    type="tel"
                    name="phone"
                    maxLength={11}
                    value={addressForm.phone}
                    onChange={handleAddressInputChange}

                    className={`luxury-input-sm ${addressErrors.phone ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.phone && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.phone}
                    </p>
                  )}
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label className="luxury-label-sm">Street Address *</label>
                <input
                  type="text"
                  name="streetAddress"
                  maxLength={100}
                  value={addressForm.streetAddress}
                  onChange={handleAddressInputChange}
                  placeholder="House/Flat No., Building, Street, Area"
                  className={`luxury-input-sm ${addressErrors.streetAddress ? "luxury-input-error" : ""}`}
                />
                {addressErrors.streetAddress && (
                  <p className="luxury-error-text mt-1">
                    {addressErrors.streetAddress}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* City */}
                <div>
                  <label className="luxury-label-sm">City *</label>
                  {cityOptions.length > 0 ? (
                    <select
                      name="city"
                      value={addressForm.city}
                      onChange={handleAddressInputChange}
                      className={`luxury-input-sm ${addressErrors.city ? "luxury-input-error" : ""}`}
                    >
                      {cityOptions.map((c) => (
                        <option key={c} value={c} className="bg-[#0B1713]">
                          {c}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      name="city"
                      maxLength={30}
                      value={addressForm.city}
                      onChange={handleAddressInputChange}
                      placeholder="City / District"
                      className={`luxury-input-sm ${addressErrors.city ? "luxury-input-error" : ""}`}
                    />
                  )}
                  {addressErrors.city && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.city}
                    </p>
                  )}
                </div>

                {/* State */}
                <div>
                  <label className="luxury-label-sm">State *</label>
                  <input
                    type="text"
                    name="state"
                    maxLength={30}
                    value={addressForm.state}
                    onChange={handleAddressInputChange}
                    placeholder="State"
                    className={`luxury-input-sm ${addressErrors.state ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.state && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.state}
                    </p>
                  )}
                </div>

                {/* Pincode */}
                <div>
                  <label className="luxury-label-sm">Pincode *</label>
                  <input
                    type="text"
                    name="pincode"
                    maxLength={6}
                    value={addressForm.pincode}
                    onChange={handlePincodeChange}
                    placeholder="6-digit pincode"
                    className={`luxury-input-sm ${addressErrors.pincode ? "luxury-input-error" : ""}`}
                  />
                  {addressErrors.pincode && (
                    <p className="luxury-error-text mt-1">
                      {addressErrors.pincode}
                    </p>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2 pt-2 cursor-pointer text-xs text-[#D0C5AF]">
                <input
                  type="checkbox"
                  checked={addressForm.isDefault}
                  onChange={(e) =>
                    setAddressForm({
                      ...addressForm,
                      isDefault: e.target.checked,
                    })
                  }
                  className="rounded accent-[#FFE9B0]"
                />
                Set as default delivery address
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddressModal(false);
                    setAddressErrors({});
                  }}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                               <button
                  type="submit"
                  disabled={savingAddress}
                  className="luxury-btn-gold disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {savingAddress ? "Saving..." : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* --- CONFIRM DELETE ADDRESS MODAL --- */}
      {addressToDelete && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={22} />
            </div>

            <h3 className="luxury-modal-title">Delete Address?</h3>
            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              Are you sure you want to delete this address?
            </p>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setAddressToDelete(null)}
                className="luxury-btn-outline"
              >
                Cancel
              </button>
                         <button
                type="button"
                disabled={deletingAddress}
                onClick={handleConfirmDeleteAddress}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {deletingAddress ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- CHANGE PASSWORD MODAL --- */}
      {showPasswordModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <h3 className="luxury-modal-title">CHANGE PASSWORD</h3>

            <form onSubmit={handleChangePassword} className="space-y-4">
              {/* Current Password */}
              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="luxury-label-sm !mb-0">
                    Current Password *
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-[11px] text-[#FFE9B0] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                            <div className="relative">
                  <input
                    type={showPasswords.current ? "text" : "password"}
                    name="currentPassword"
                    maxLength={32}
                    value={passwordForm.currentPassword}
                    onChange={handlePasswordInputChange}
                    placeholder="••••••••"
                    className={`luxury-input-sm pr-10 ${passwordErrors.currentPassword ? "luxury-input-error" : ""}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((p) => ({ ...p, current: !p.current }))
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0] transition-colors cursor-pointer"
                  >
                    {showPasswords.current ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
                {passwordErrors.currentPassword && (
                  <p className="luxury-error-text mt-1">
                    {passwordErrors.currentPassword}
                  </p>
                )}
              </div>

              {/* New Password */}
              <div>
                <label className="luxury-label-sm">New Password *</label>
                <div className="relative">
                  <input
                    type={showPasswords.new ? "text" : "password"}
                    name="newPassword"
                    maxLength={32}
                    value={passwordForm.newPassword}
                    onChange={handlePasswordInputChange}
                    placeholder="••••••••"
                    className={`luxury-input-sm pr-10 ${passwordErrors.newPassword ? "luxury-input-error" : ""}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((p) => ({ ...p, new: !p.new }))
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0] transition-colors cursor-pointer"
                  >
                    {showPasswords.new ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
                {passwordErrors.newPassword && (
                  <p className="luxury-error-text mt-1">
                    {passwordErrors.newPassword}
                  </p>
                )}
              </div>

              {/* Confirm New Password */}
              <div>
                <label className="luxury-label-sm">
                  Confirm New Password *
                </label>
                <div className="relative">
                  <input
                    type={showPasswords.confirm ? "text" : "password"}
                    name="confirmPassword"
                    maxLength={32}
                    value={passwordForm.confirmPassword}
                    onChange={handlePasswordInputChange}
                    placeholder="••••••••"
                    className={`luxury-input-sm pr-10 ${passwordErrors.confirmPassword ? "luxury-input-error" : ""}`}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowPasswords((p) => ({ ...p, confirm: !p.confirm }))
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D0C5AF]/60 hover:text-[#FFE9B0] transition-colors cursor-pointer"
                  >
                    {showPasswords.confirm ? (
                      <EyeOff size={16} />
                    ) : (
                      <Eye size={16} />
                    )}
                  </button>
                </div>
                {passwordErrors.confirmPassword && (
                  <p className="luxury-error-text mt-1">
                    {passwordErrors.confirmPassword}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordErrors({});
                    setShowPasswords({
                      current: false,
                      new: false,
                      confirm: false,
                    });
                  }}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" className="luxury-btn-gold">
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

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
                className="bg-red-500/80 hover:bg-red-600 text-white px-5 py-2 rounded-sm text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
