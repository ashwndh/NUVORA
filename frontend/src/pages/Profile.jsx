import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Phone, MapPin, Plus, Edit2, Trash2, Key, Check ,ArrowLeft} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';

const Profile = () => {
  const { user, setUser } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Address Modal States
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressForm, setAddressForm] = useState({
    fullName: '',
    phone: '',
    streetAddress: '',
    city: '',
    state: '',
    pincode: '',
    isDefault: false,
  });

  // Change Password Modal States
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({}); 

  const navigate = useNavigate();

  // Fetch profile
  const fetchProfile = async () => {
    try {
      const response = await api.get('/users/profile');
      if (response.data.success) {
        setProfileData(response.data.user);
        setUser(response.data.user);
      }
    } catch (error) {
      toast.error('Failed to load profile');
      navigate('/login');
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
      fullName: '',
      phone: '',
      streetAddress: '',
      city: '',
      state: '',
      pincode: '',
      isDefault: false,
    });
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
    setShowAddressModal(true);
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      if (editingAddressId) {
        const response = await api.put(`/users/address/${editingAddressId}`, addressForm);
        toast.success(response.data.message || 'Address updated successfully');
      } else {
        const response = await api.post('/users/address', addressForm);
        toast.success(response.data.message || 'New address added successfully');
      }
      setShowAddressModal(false);
      fetchProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save address');
    }
  };
  // Handle Pincode entry with automatic city & state lookup
  const handlePincodeChange = async (e) => {
    const rawVal = e.target.value.replace(/\D/g, '').slice(0, 6); // numbers only, max 6 digits
    setAddressForm((prev) => ({ ...prev, pincode: rawVal }));

    // When 6 digits are typed, auto-fetch city and state
    if (rawVal.length === 6) {
      try {
        const res = await fetch(`https://api.postalpincode.in/pincode/${rawVal}`);
        const data = await res.json();
        if (data && data[0]?.Status === 'Success' && data[0].PostOffice?.length > 0) {
          const postOffice = data[0].PostOffice[0];
          setAddressForm((prev) => ({
            ...prev,
            city: postOffice.District || postOffice.Name || prev.city,
            state: postOffice.State || prev.state,
          }));
          toast.success(`Location detected: ${postOffice.District || postOffice.Name}, ${postOffice.State}`);
        } else {
          toast.error('Invalid Pincode: location not found');
        }
      } catch (err) {
        console.error('Pincode fetch error:', err);
      }
    }
  };
  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      const response = await api.delete(`/users/address/${id}`);
      toast.success(response.data.message || 'Address deleted successfully');
      fetchProfile();
    } catch (error) {
      toast.error('Failed to delete address');
    }
  };

   // ---------------- CHANGE PASSWORD HANDLER ----------------
  // Real-time typing & 32-character limit warning
  const handlePasswordInputChange = (e) => {
    const { name, value } = e.target;
    setPasswordForm((prev) => ({ ...prev, [name]: value }));

    if (value.length >= 32) {
      setPasswordErrors((prev) => ({ ...prev, [name]: 'Maximum 32 characters reached' }));
    } else if (passwordErrors[name]) {
      setPasswordErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validatePasswordForm = () => {
    const errs = {};
    const { currentPassword, newPassword, confirmPassword } = passwordForm;

    // 1. Current Password
    if (!currentPassword) {
      errs.currentPassword = 'Current password is required';
    }

    // 2. New Password Checks
    if (!newPassword) {
      errs.newPassword = 'New password is required';
    } else if (/\s/.test(newPassword)) {
      errs.newPassword = 'Password cannot contain spaces';
    } else if (newPassword.length < 6) {
      errs.newPassword = 'Password must be at least 6 characters';
    } else if (newPassword.length > 32) {
      errs.newPassword = 'Password cannot exceed 32 characters';
    } else if (!/[A-Z]/.test(newPassword)) {
      errs.newPassword = 'Must contain at least one uppercase letter (A-Z)';
    } else if (!/[a-z]/.test(newPassword)) {
      errs.newPassword = 'Must contain at least one lowercase letter (a-z)';
    } else if (!/[0-9]/.test(newPassword)) {
      errs.newPassword = 'Must contain at least one number (0-9)';
    } else if (!/[!@#$%^&*(),.?":{}|<>_\-]/.test(newPassword)) {
      errs.newPassword = 'Must contain at least one special character (!@#$%^&*)';
    } else if (currentPassword && currentPassword === newPassword) {
      errs.newPassword = 'New password cannot be the same as current password';
    }

    // 3. Confirm Password Match
    if (!confirmPassword) {
      errs.confirmPassword = 'Confirm your new password';
    } else if (newPassword !== confirmPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }

    setPasswordErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!validatePasswordForm()) return;

    try {
      const response = await api.put('/users/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success(response.data.message || 'Password changed successfully');
      setShowPasswordModal(false);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordErrors({});
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change password');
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

      <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1">
        
                <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-[#D0C5AF]/70 hover:text-[#FFE9B0] uppercase tracking-wider mb-6 transition-colors"
        >
          <ArrowLeft size={14} /> Back to Home
        </Link>

        {/* Page Title */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 border-b border-[#30463B]/50 pb-6">
          <div>
            <h1 className="text-3xl font-heading font-medium text-[#E5E2E1] tracking-wide uppercase">
              MY ACCOUNT
            </h1>
            <p className="text-xs text-[#D0C5AF]/70 mt-1">
              Manage your personal information, security, and addresses.
            </p>
          </div>

               <div className="flex items-center gap-3">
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
          </div>

        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Left Column: Personal Info Card */}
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
                <span className="text-[#D0C5AF]/60 block mb-1">EMAIL ADDRESS</span>
                <span className="text-[#E5E2E1] font-medium flex items-center gap-2">
                  <Mail size={14} className="text-[#FFE9B0]" /> {profileData?.email}
                </span>
              </div>
              <div>
                <span className="text-[#D0C5AF]/60 block mb-1">PHONE NUMBER</span>
                <span className="text-[#E5E2E1] font-medium flex items-center gap-2">
                  <Phone size={14} className="text-[#FFE9B0]" /> {profileData?.phone || 'Not provided'}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: Address Management */}
          <div className="lg:col-span-2 space-y-6">
            <div className="luxury-panel">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-[#30463B]/40">
                <div className="flex items-center gap-2.5">
                  <MapPin className="text-[#FFE9B0]" size={20} />
                  <h2 className="text-lg font-heading font-semibold text-[#E5E2E1] uppercase tracking-wider">
                    SAVED ADDRESSES
                  </h2>
                </div>
                <button onClick={handleOpenAddAddress} className="luxury-btn-accent">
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
                          ? 'border-[#FFE9B0]/60 bg-[#1C1B1B]'
                          : 'border-[#30463B]/50 bg-[#131313]'
                      }`}
                    >
                      {addr.isDefault && (
                        <span className="absolute top-3 right-3 text-[10px] uppercase font-bold tracking-wider bg-[#FFE9B0] text-[#131313] px-2 py-0.5 rounded-sm flex items-center gap-1">
                          <Check size={10} /> Default
                        </span>
                      )}
                      <div className="mb-4">
                        <h4 className="font-semibold text-sm text-[#E5E2E1] mb-1">{addr.fullName}</h4>
                        <p className="text-xs text-[#D0C5AF]/80 leading-relaxed">
                          {addr.streetAddress},<br />
                          {addr.city}, {addr.state} - {addr.pincode}
                        </p>
                        <p className="text-xs text-[#D0C5AF]/60 mt-2">
                          Phone: <span className="text-[#E5E2E1]">{addr.phone}</span>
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
                          onClick={() => handleDeleteAddress(addr._id)}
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
        </div>
      </main>

      {/* --- ADD / EDIT ADDRESS MODAL --- */}
      {showAddressModal && (
        <div className="luxury-modal-backdrop">
          <div className="luxury-modal-box">
            <h3 className="luxury-modal-title">
              {editingAddressId ? 'EDIT ADDRESS' : 'ADD NEW ADDRESS'}
            </h3>

            <form onSubmit={handleSaveAddress} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="luxury-label-sm">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.fullName}
                    onChange={(e) => setAddressForm({ ...addressForm, fullName: e.target.value })}
                    className="luxury-input-sm"
                  />
                </div>
                               <div>
                  <label className="luxury-label-sm">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={addressForm.phone}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        phone: e.target.value.replace(/\D/g, '').slice(0, 10),
                      })
                    }
                    placeholder="9876543210"
                    className="luxury-input-sm"
                  />
                </div>
              </div>

              <div>
                <label className="luxury-label-sm">Street Address *</label>
                <input
                  type="text"
                  required
                  value={addressForm.streetAddress}
                  onChange={(e) => setAddressForm({ ...addressForm, streetAddress: e.target.value })}
                  className="luxury-input-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="luxury-label-sm">City *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    className="luxury-input-sm"
                  />
                </div>
                <div>
                  <label className="luxury-label-sm">State *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    className="luxury-input-sm"
                  />
                </div>
                               <div>
                  <label className="luxury-label-sm">Pincode *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={addressForm.pincode}
                    onChange={handlePincodeChange}
                    placeholder="6-digit pincode"
                    className="luxury-input-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 pt-2 cursor-pointer text-xs text-[#D0C5AF]">
                <input
                  type="checkbox"
                  checked={addressForm.isDefault}
                  onChange={(e) => setAddressForm({ ...addressForm, isDefault: e.target.checked })}
                  className="rounded accent-[#FFE9B0]"
                />
                Set as default delivery address
              </label>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => setShowAddressModal(false)}
                  className="luxury-btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" className="luxury-btn-gold">
                  Save Address
                </button>
              </div>
            </form>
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
                  <label className="luxury-label-sm !mb-0">Current Password *</label>
                  <Link to="/forgot-password" className="text-[11px] text-[#FFE9B0] hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <input
                  type="password"
                  name="currentPassword"
                  maxLength={32}
                  value={passwordForm.currentPassword}
                  onChange={handlePasswordInputChange}
                  placeholder="••••••••"
                  className={`luxury-input-sm ${passwordErrors.currentPassword ? 'luxury-input-error' : ''}`}
                />
                {passwordErrors.currentPassword && (
                  <p className="luxury-error-text mt-1">{passwordErrors.currentPassword}</p>
                )}
              </div>

              {/* New Password */}
              <div>
                <label className="luxury-label-sm">New Password *</label>
                <input
                  type="password"
                  name="newPassword"
                  maxLength={32}
                  value={passwordForm.newPassword}
                  onChange={handlePasswordInputChange}
                  placeholder="••••••••"
                  className={`luxury-input-sm ${passwordErrors.newPassword ? 'luxury-input-error' : ''}`}
                />
                {passwordErrors.newPassword && (
                  <p className="luxury-error-text mt-1">{passwordErrors.newPassword}</p>
                )}
              </div>

              {/* Confirm New Password */}
              <div>
                <label className="luxury-label-sm">Confirm New Password *</label>
                <input
                  type="password"
                  name="confirmPassword"
                  maxLength={32}
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordInputChange}
                  placeholder="••••••••"
                  className={`luxury-input-sm ${passwordErrors.confirmPassword ? 'luxury-input-error' : ''}`}
                />
                {passwordErrors.confirmPassword && (
                  <p className="luxury-error-text mt-1">{passwordErrors.confirmPassword}</p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-[#30463B]/40">
                <button
                  type="button"
                  onClick={() => {
                    setShowPasswordModal(false);
                    setPasswordErrors({});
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
    </div>
  );
};

export default Profile;
