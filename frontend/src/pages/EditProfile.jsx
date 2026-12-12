import { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Camera, Loader2, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import { isValidIndianPhone } from "../utils/phoneValidator";

const EditProfile = () => {
  const { user, setUser } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    profileImage: "",
  });
  const [loading, setLoading] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errors, setErrors] = useState({});

  // 2-Step Email Change States
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailStep, setEmailStep] = useState(1); // 1 = current email OTP, 2 = enter new email, 3 = verify new email OTP
  const [currentOtp, setCurrentOtp] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newEmailOtp, setNewEmailOtp] = useState("");
  const [newEmailError, setNewEmailError] = useState("");
  const [currentOtpSent, setCurrentOtpSent] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const fileInputRef = useRef(null);
  const navigate = useNavigate();
  const [emailTimer, setEmailTimer] = useState(60);

  // Email Change OTP timer counter
  useEffect(() => {
    let interval;
    if (
      showEmailModal &&
      (currentOtpSent || emailStep === 3) &&
      emailTimer > 0
    ) {
      interval = setInterval(() => {
        setEmailTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [showEmailModal, currentOtpSent, emailStep, emailTimer]);
  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || "",
        phone: user.phone || "",
        profileImage: user.profileImage || "",
      });
    }
  }, [user]);

  // handle direct file upload to Cloudinary
  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (jpg, png, webp)");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image size must be less than 5MB");
      return;
    }

    const uploadData = new FormData();
    uploadData.append("image", file);

    try {
      setUploadingImage(true);
      const response = await api.post("/users/upload-image", uploadData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (response.data.success) {
        toast.success(
          response.data.message || "Profile photo uploaded to Cloudinary!",
        );
        setFormData((prev) => ({
          ...prev,
          profileImage: response.data.profileImage,
        }));
        setUser((prev) => ({
          ...prev,
          profileImage: response.data.profileImage,
        }));
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to upload photo");
    } finally {
      setUploadingImage(false);
    }
  };

  // handle typing & real-time character limit warnings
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

    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === "name" && value.length >= 30) {
      setErrors((prev) => ({ ...prev, name: "Maximum 30 characters reached" }));
    } else if (name !== "phone" && errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  // Validate fields before submitting
  const validateForm = () => {
    const errs = {};
    const trimmedName = formData.name.trim();

    // Name validation: 3-30 letters only
    if (!trimmedName) {
      errs.name = "Full name is required";
    } else if (trimmedName.length < 3) {
      errs.name = "Name must be at least 3 characters";
    } else if (trimmedName.length > 30) {
      errs.name = "Name cannot exceed 30 characters";
    } else if (!/^[A-Za-z\s]+$/.test(trimmedName)) {
      errs.name = "Name can only contain letters";
    }

    // Phone validation: optional, but if entered must be 10 digits starting with 6-9
    const trimmedPhone = formData.phone.trim();
    if (trimmedPhone && !isValidIndianPhone(trimmedPhone)) {
      errs.phone = "Enter a valid 10-digit mobile number (starts with 6-9)";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  // Name and phone update
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return; // Stop submit if errors exist

    setLoading(true);
    try {
      const response = await api.put("/users/profile", formData);
      if (response.data.success) {
        toast.success(response.data.message || "Profile updated successfully");
        setUser({ ...user, ...response.data.user });
        navigate("/profile");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  // 1. Send OTP to Current Email
  const handleSendCurrentEmailOtp = async () => {
    setEmailLoading(true);
    try {
      const response = await api.post("/users/change-email/current/send-otp");
      if (response.data.success) {
        toast.success(response.data.message || "OTP sent to current email");
        setCurrentOtpSent(true);
        setEmailTimer(60);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to send OTP to current email",
      );
    } finally {
      setEmailLoading(false);
    }
  };

  // 2. Verify Current Email OTP
  const handleVerifyCurrentEmailOtp = async (e) => {
    e.preventDefault();
    if (!currentOtp || currentOtp.length < 6) {
      toast.error("Please enter the 6-digit OTP");
      return;
    }
    setEmailLoading(true);
    try {
      const response = await api.post("/users/change-email/current/verify", {
        otp: currentOtp,
      });
      if (response.data.success) {
        toast.success("Current email verified! Now enter your new email.");
        setEmailStep(2); // Move to Step 2
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setEmailLoading(false);
    }
  };

  // Handle typing & real-time check for same email
  const handleNewEmailChange = (e) => {
    const val = e.target.value;
    setNewEmail(val);

    const clean = val.trim().toLowerCase();
    const current = (user?.email || "").trim().toLowerCase();

    if (clean && clean === current) {
      setNewEmailError("New email cannot be the same as your current email");
    } else {
      setNewEmailError("");
    }
  };

  // 3. Send OTP to New Email
  const handleSendNewEmailOtp = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleanEmail = newEmail.trim().toLowerCase();
    const current = (user?.email || "").trim().toLowerCase();

    if (!cleanEmail) {
      setNewEmailError("Please enter a new email address");
      toast.error("Please enter a new email address");
      return;
    }
    if (cleanEmail === current) {
      setNewEmailError("New email cannot be the same as your current email");
      toast.error("New email cannot be the same as your current email");
      return;
    }
    const localPart = cleanEmail.split("@")[0] || "";
    if (
      !/^[a-zA-Z0-9][a-zA-Z0-9._%+-]*[a-zA-Z0-9]@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(
        cleanEmail,
      ) ||
      localPart.length < 3
    ) {
      setNewEmailError("Enter a valid email (at least 3 characters before @)");
      toast.error("Enter a valid email (at least 3 characters before @)");
      return;
    }
    if (
      cleanEmail.toLowerCase().endsWith("@gmail.com") &&
      (localPart.length < 3 || localPart.length > 30)
    ) {
      setNewEmailError("Gmail address must have 3 to 30 characters before @");
      toast.error("Gmail address must have 3 to 30 characters before @");
      return;
    }

    setNewEmailError("");
    setEmailLoading(true);
    try {
      const response = await api.post("/users/change-email/send-otp", {
        newEmail: cleanEmail,
      });
      if (response.data.success) {
        toast.success(response.data.message || "OTP sent to your new email");
        setEmailStep(3);
        setEmailTimer(60); // Move to Step 3
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to send OTP to new email",
      );
    } finally {
      setEmailLoading(false);
    }
  };

  // 4. Verify New Email OTP and Finish
  const handleVerifyNewEmailOtp = async (e) => {
    e.preventDefault();
    if (!newEmailOtp || newEmailOtp.length < 6) {
      toast.error("Please enter the 6-digit OTP sent to new email");
      return;
    }

    setEmailLoading(true);
    try {
      const response = await api.put("/users/change-email/verify", {
        newEmail: newEmail.trim(),
        otp: newEmailOtp,
      });
      if (response.data.success) {
        toast.success("Email updated successfully!");
        setUser({ ...user, email: newEmail.trim() });
        setShowEmailModal(false);
        // Reset state
        setEmailStep(1);
        setCurrentOtp("");
        setNewEmail("");
        setNewEmailOtp("");
        setCurrentOtpSent(false);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid or expired OTP");
    } finally {
      setEmailLoading(false);
    }
  };

  // Reset modal when closing
  const handleCloseEmailModal = () => {
    setShowEmailModal(false);
    setEmailStep(1);
    setCurrentOtp("");
    setNewEmail("");
    setNewEmailOtp("");
    setCurrentOtpSent(false);
  };

  const [showRemovePhotoModal, setShowRemovePhotoModal] = useState(false);
  const [removingPhoto, setRemovingPhoto] = useState(false);

  const handleRemovePhoto = async () => {
    setRemovingPhoto(true);
    try {
      const res = await api.put("/users/profile", {
        name: formData.name || user?.name,
        phone: formData.phone || user?.phone,
        profileImage: "",
      });
      if (res.data.success) {
        setFormData((prev) => ({ ...prev, profileImage: "" }));
        setUser(res.data.user);
        setShowRemovePhotoModal(false);
        toast.success("Profile photo removed");
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to remove photo");
    } finally {
      setRemovingPhoto(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1713] text-[#F5F0E8] flex flex-col font-sans">
      <Navbar />

      <main className="max-w-2xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1">
        <div className="mb-6">
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 text-xs text-[#D0C5AF]/70 hover:text-[#FFE9B0] uppercase tracking-wider mb-4 transition-colors"
          >
            <ArrowLeft size={14} /> Back to Profile
          </Link>
          <h1 className="text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
            EDIT PROFILE
          </h1>
          <p className="text-xs text-[#D0C5AF]/70 mt-1">
            Update your public profile, photo, and personal information.
          </p>
        </div>

        <div className="luxury-panel sm:p-10">
          {/* Avatar Upload Section */}
          <div className="flex flex-col items-center mb-8 pb-8 border-b border-[#30463B]/40">
            <div className="relative group">
              <div className="w-24 h-24 rounded-full bg-[#1C1B1B] border-2 border-[#4D4635] overflow-hidden flex items-center justify-center text-[#FFE9B0] text-3xl font-bold font-heading shadow-lg">
                {formData.profileImage ? (
                  <img
                    src={formData.profileImage}
                    alt={formData.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  formData.name?.charAt(0) || user?.name?.charAt(0) || "U"
                )}
              </div>

              {/* Camera Icon Overlay */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                title="Change Photo"
                className="absolute bottom-0 right-0 p-2 rounded-full bg-[#FFE9B0] text-[#131313] hover:bg-[#ebd59f] transition-all shadow-md disabled:opacity-50"
              >
                {uploadingImage ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Camera size={16} />
                )}
              </button>
            </div>

            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="luxury-btn-outline !py-1.5 !px-3.5 text-[11px] flex items-center gap-1.5 cursor-pointer"
              >
                <Camera size={13} />
                <span>{uploadingImage ? "Uploading..." : "Upload Photo"}</span>
              </button>

              {formData.profileImage && (
                <button
                  type="button"
                  onClick={() => setShowRemovePhotoModal(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm bg-red-950/40 hover:bg-red-900/70 text-red-300 hover:text-white border border-red-500/40 text-[11px] font-semibold uppercase tracking-wider transition-all cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Remove Photo</span>
                </button>
              )}
            </div>

            <span className="text-[10px] text-[#D0C5AF]/50 mt-1">
              Supports JPG, PNG, WEBP (Max 5MB)
            </span>
          </div>

          {/* Main Edit Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Full Name */}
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
                <p className="luxury-error-text mt-1">{errors.name}</p>
              )}
            </div>

            {/* Email Display & Change Button */}
            <div>
              <label className="luxury-label">EMAIL ADDRESS</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="flex-1 bg-[#1C1B1B]/50 text-[#D0C5AF]/60 px-4 py-3.5 text-sm rounded-sm border border-[#4D4635]/30 cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => setShowEmailModal(true)}
                  className="luxury-btn-outline gap-1.5"
                >
                  <Mail size={14} /> Change
                </button>
              </div>
              <span className="text-[10px] text-[#D0C5AF]/50 mt-1 block">
                Email change requires OTP verification on your new email.
              </span>
            </div>

            {/* Phone Number */}
            <div>
              <label className="luxury-label">PHONE NUMBER</label>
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
                <p className="luxury-error-text mt-1">{errors.phone}</p>
              )}
            </div>

            <div className="pt-4 flex justify-end gap-3 border-t border-[#30463B]/40">
              <Link to="/profile" className="luxury-btn-outline">
                Cancel
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="luxury-btn-gold"
              >
                {loading ? "SAVING..." : "SAVE CHANGES"}
              </button>
            </div>
          </form>
        </div>
      </main>
      {/* --- 2-Step Email Change Modal --- */}
      {showEmailModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-md">
            <h3 className="luxury-modal-title">CHANGE EMAIL ADDRESS</h3>

            {/* STEP 1: Verify Current Email */}
            {emailStep === 1 && (
              <div className="space-y-4">
                <p className="text-xs text-[#D0C5AF]/80">
                  Step 1 of 2: Verify your current email (
                  <span className="text-[#FFE9B0]">{user?.email}</span>) to
                  continue.
                </p>

                {!currentOtpSent ? (
                  <div className="pt-2">
                    <button
                      type="button"
                      disabled={emailLoading}
                      onClick={handleSendCurrentEmailOtp}
                      className="luxury-btn-gold w-full"
                    >
                      {emailLoading
                        ? "Sending OTP..."
                        : "Send OTP to Current Email"}
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleVerifyCurrentEmailOtp}
                    className="space-y-4"
                  >
                    <div>
                      <label className="luxury-label-sm">
                        ENTER 6-DIGIT OTP *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={currentOtp}
                        onChange={(e) =>
                          setCurrentOtp(
                            e.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        placeholder="123456"
                        className="luxury-input-sm text-center tracking-[0.5em] font-bold text-[#FFE9B0]"
                      />
                      <span className="text-[10px] text-[#D0C5AF]/60 block mt-1">
                        Code sent to: {user?.email}
                      </span>
                      {/* Step 1 Resend OTP */}
                      <div className="flex items-center justify-between text-xs text-[#D0C5AF]/70 pt-2">
                        <span>Didn't receive code?</span>
                        {emailTimer > 0 ? (
                          <span className="text-[#FFE9B0] font-mono">
                            Resend in {emailTimer}s
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={emailLoading}
                            onClick={handleSendCurrentEmailOtp}
                            className="text-[#FFE9B0] hover:underline font-semibold uppercase tracking-wider cursor-pointer"
                          >
                            Resend OTP
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                      <button
                        type="button"
                        onClick={handleCloseEmailModal}
                        className="luxury-btn-outline"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={emailLoading}
                        className="luxury-btn-gold"
                      >
                        {emailLoading ? "Verifying..." : "Verify & Proceed"}
                      </button>
                    </div>
                  </form>
                )}

                {!currentOtpSent && (
                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      onClick={handleCloseEmailModal}
                      className="luxury-btn-outline"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: Enter New Email */}
            {emailStep === 2 && (
              <form onSubmit={handleSendNewEmailOtp} className="space-y-4">
                <p className="text-xs text-[#D0C5AF]/80">
                  Step 2 of 2: Enter your new email address. A verification code
                  will be sent to it.
                </p>
                <div>
                  <label className="luxury-label-sm">NEW EMAIL ADDRESS *</label>
                  <input
                    type="email"
                    required
                    maxLength={64}
                    value={newEmail}
                    onChange={handleNewEmailChange}
                    placeholder="newemail@example.com"
                    className={`luxury-input-sm ${newEmailError ? "luxury-input-error" : ""}`}
                  />
                  {newEmailError && (
                    <p className="luxury-error-text mt-1">{newEmailError}</p>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                  <button
                    type="button"
                    onClick={handleCloseEmailModal}
                    className="luxury-btn-outline"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={emailLoading}
                    className="luxury-btn-gold"
                  >
                    {emailLoading ? "Sending OTP..." : "Send OTP to New Email"}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: Verify New Email OTP */}
            {emailStep === 3 && (
              <form onSubmit={handleVerifyNewEmailOtp} className="space-y-4">
                <p className="text-xs text-[#D0C5AF]/80">
                  Enter the 6-digit verification code sent to{" "}
                  <span className="text-[#FFE9B0]">{newEmail}</span>.
                </p>
                <div>
                  <label className="luxury-label-sm">ENTER 6-DIGIT OTP *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={newEmailOtp}
                    onChange={(e) =>
                      setNewEmailOtp(
                        e.target.value.replace(/\D/g, "").slice(0, 6),
                      )
                    }
                    placeholder="123456"
                    className="luxury-input-sm text-center tracking-[0.5em] font-bold text-[#FFE9B0]"
                  />
                  {/* Resend OTP */}
                  <div className="flex items-center justify-between text-xs text-[#D0C5AF]/70 pt-2">
                    <span>Didn't receive code?</span>
                    {emailTimer > 0 ? (
                      <span className="text-[#FFE9B0] font-mono">
                        Resend in {emailTimer}s
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={emailLoading}
                        onClick={handleSendNewEmailOtp}
                        className="text-[#FFE9B0] hover:underline font-semibold uppercase tracking-wider cursor-pointer"
                      >
                        Resend OTP
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                  <button
                    type="button"
                    onClick={() => setEmailStep(2)}
                    className="luxury-btn-outline"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={emailLoading}
                    className="luxury-btn-gold"
                  >
                    {emailLoading ? "Verifying..." : "Confirm & Update Email"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
      {/* --- CONFIRM REMOVE PHOTO MODAL --- */}
      {showRemovePhotoModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box max-w-sm text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
              <Trash2 size={22} />
            </div>

            <h3 className="luxury-modal-title">Remove Profile Photo?</h3>
            <p className="text-xs text-[#D0C5AF]/80 mb-6">
              Are you sure you want to remove your current profile picture?
            </p>

            <div className="flex justify-center gap-3">
              <button
                type="button"
                disabled={removingPhoto}
                onClick={() => setShowRemovePhotoModal(false)}
                className="luxury-btn-outline cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removingPhoto}
                onClick={handleRemovePhoto}
                className="px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-sm bg-red-600/80 hover:bg-red-600 text-white border border-red-500/40 transition-colors cursor-pointer"
              >
                {removingPhoto ? "Removing..." : "Confirm Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EditProfile;
