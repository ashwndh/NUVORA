import  User from '../models/userModel.js';
import OTP from '../models/otpModel.js';
import { sendOtpEmail } from '../services/emailService.js';
import cloudinary from '../config/cloudinary.js';

//6 digit otp function

const generateOtpNumber =()=>{
    return Math.floor(100000+Math.random()*900000).toString();
};


//1.show the profile details

export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    const userObj = user.toObject();
    const hasPassword = Boolean(user.password);
    delete userObj.password;

    res.status(200).json({
      success: true,
      user: {
        ...userObj,
        hasPassword,
      },
    });
  } catch (error) {
    next(error);
  }
};

//2.edit the profile details

export const updateUserProfile=async(req,res,next)=>{
    try{
        const user=await User.findById(req.user._id);
        if(!user){
            res.status(404);
            throw new Error('user not found')
        }
        user.name=req.body.name || user.name;
        user.phone=req.body.phone || user.phone;
        if(req.body.profileImage){
            user.profileImage=req.body.profileImage;
        }

        const updatedUser= await user.save();

        res.status(200).json({
                success: true,
      message: 'profile updated succesfully',
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        profileImage: updatedUser.profileImage,
        role: updatedUser.role,
      },
        })



    }catch(error){
        next(error)
    }
}

// 3.change pasword
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Block users who signed up with Google first (no password exists)
    if (!user.password) {
      res.status(400);
      throw new Error('Accounts created with Google do not have a password and cannot change password.');
    }

    if (!currentPassword || !newPassword) {
      res.status(400);
      throw new Error('Please enter both current and new password');
    }

    // Check existing password
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      res.status(400);
      throw new Error('Current password is incorrect');
    }

    // Check new password strength (no spaces, 6+ chars, uppercase, lowercase, number, symbol)
    if (/\s/.test(newPassword)) {
      res.status(400);
      throw new Error('New password cannot contain spaces');
    }
        // Disallow setting the same password
    if (currentPassword === newPassword) {
      res.status(400);
      throw new Error('New password cannot be the same as current password');
    }

    // Limit length to 32 characters
    if (newPassword.length > 32) {
      res.status(400);
      throw new Error('New password cannot exceed 32 characters');
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{6,}$/;
    if (!passwordRegex.test(newPassword)) {
      res.status(400);
      throw new Error('New password must be at least 6 characters and contain uppercase, lowercase, number, and a special character');
    }

    // Save new password
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
};

// 4a. Send OTP to CURRENT email to start email change
export const sendCurrentEmailOtp = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Google-only users cannot change email
    if (!user.password) {
      res.status(400);
      throw new Error('Google-authenticated accounts cannot change their email.');
    }

    const otp = generateOtpNumber();
    await OTP.deleteMany({ email: user.email, type: 'current_email_verify' });
    await OTP.create({ email: user.email, otp, type: 'current_email_verify' });

    await sendOtpEmail(user.email, otp, 'Verify Current Email for Email Change');
    console.log(`CURRENT EMAIL OTP FOR ${user.email}: ${otp}`);

    res.status(200).json({
      success: true,
      message: `OTP sent to your current email (${user.email})`,
    });
  } catch (error) {
    next(error);
  }
};

// 4b. Verify CURRENT email OTP to unlock entering new email
export const verifyCurrentEmailOtp = async (req, res, next) => {
  try {
    const { otp } = req.body;
    if (!otp) {
      res.status(400);
      throw new Error('Please enter the OTP');
    }

    const user = await User.findById(req.user._id);
    const otpRecord = await OTP.findOne({
      email: user.email,
      otp,
      type: 'current_email_verify',
    });

    if (!otpRecord) {
      res.status(400);
      throw new Error('Invalid or expired OTP');
    }

    // Delete used OTP
    await OTP.deleteOne({ _id: otpRecord._id });

    res.status(200).json({
      success: true,
      message: 'Current email verified. You may now enter your new email.',
    });
  } catch (error) {
    next(error);
  }
};


// 4. OTP send to the new email for changing email
export const sendEmailChangeOtp = async (req, res, next) => {
  try {
    const { newEmail } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Block users who signed up with Google first
    if (!user.password) {
      res.status(400);
      throw new Error('Accounts created with Google cannot change their email address.');
    }

      if (!newEmail) {
      res.status(400);
      throw new Error('Enter the new email');
    }

    const cleanNewEmail = newEmail.trim().toLowerCase();
    const currentEmail = user.email.trim().toLowerCase();

    // Disallow changing to the current email
    if (cleanNewEmail === currentEmail) {
      res.status(400);
      throw new Error('New email cannot be the same as your current email');
    }

    // Check if another user is already using this email
    const emailExists = await User.findOne({ email: cleanNewEmail });
    if (emailExists) {
      res.status(400);
      throw new Error('Email is already registered with another account');
    }
    if (emailExists) {
      res.status(400);
      throw new Error('Email already exists');
    }

    const otp = generateOtpNumber();
    await OTP.deleteMany({ email: newEmail, type: 'email_change' });
    await OTP.create({ email: newEmail, otp, type: 'email_change' });

    // Send OTP to new email
    await sendOtpEmail(newEmail, otp, 'Email Change Verification');
    res.status(200).json({
      success: true,
      message: `OTP sent to your new email (${newEmail})`,
    });
  } catch (error) {
    next(error);
  }
};

//5.update the email when after verifies the otp
export const verifyEmailChangeOtp = async (req, res, next) => {
  try {
    const { newEmail, otp } = req.body;
    if (!newEmail || !otp) {
      res.status(400);
      throw new Error('enter Email and OTP');
    }
        const cleanNewEmail = newEmail.trim().toLowerCase();
    const currentEmail = user.email.trim().toLowerCase();

    if (cleanNewEmail === currentEmail) {
      res.status(400);
      throw new Error('New email cannot be the same as your current email');
    }
    const otpRecord = await OTP.findOne({ email: newEmail, otp, type: 'email_change' });
    if (!otpRecord) {
      res.status(400);
      throw new Error('invalid otp');
    }
    const user = await User.findById(req.user._id);
    user.email = newEmail;
    await user.save();
    await OTP.deleteOne({ _id: otpRecord._id });
    res.status(200).json({
      success: true,
      message: 'email updated successfully',
      email: user.email,
    });
  } catch (error) {
    next(error);
  }
};



//===> ADDRESS management <===//

   // 6. Add Address
  export const addAddress = async (req, res, next) => {
  try {
    const { fullName, phone, streetAddress, city, state, pincode, isDefault } = req.body;

    const trimmedName = (fullName || '').trim();
    const trimmedPhone = (phone || '').trim();
    const trimmedStreet = (streetAddress || '').trim();
    const trimmedCity = (city || '').trim();
    const trimmedState = (state || '').trim();
    const trimmedPin = (pincode || '').trim();

    if (!trimmedName || !trimmedPhone || !trimmedStreet || !trimmedCity || !trimmedState || !trimmedPin) {
      res.status(400);
      throw new Error('All address fields are required');
    }

    if (trimmedName.length < 3 || trimmedName.length > 30 || !/^[A-Za-z\s]+$/.test(trimmedName)) {
      res.status(400);
      throw new Error('Name must be between 3 and 30 characters and contain letters only');
    }

    if (!/^[6-9]\d{9}$/.test(trimmedPhone)) {
      res.status(400);
      throw new Error('Please enter a valid 10-digit mobile number (starts with 6-9)');
    }

    if (trimmedStreet.length < 5 || trimmedStreet.length > 100) {
      res.status(400);
      throw new Error('Street address must be between 5 and 100 characters');
    }

    if (trimmedCity.length < 2 || trimmedCity.length > 30 || !/^[A-Za-z\s]+$/.test(trimmedCity)) {
      res.status(400);
      throw new Error('City must be between 2 and 30 characters and contain letters only');
    }

    if (trimmedState.length < 2 || trimmedState.length > 30 || !/^[A-Za-z\s]+$/.test(trimmedState)) {
      res.status(400);
      throw new Error('State must be between 2 and 30 characters and contain letters only');
    }

    if (!/^[1-9][0-9]{5}$/.test(trimmedPin)) {
      res.status(400);
      throw new Error('Please enter a valid 6-digit postal pincode');
    }

    const user = await User.findById(req.user._id);
    if (isDefault) {
      user.addresses.forEach((addr) => (addr.isDefault = false));
    }
    const shouldBeDefault = user.addresses.length === 0 ? true : isDefault || false;
    user.addresses.push({
      fullName: trimmedName,
      phone: trimmedPhone,
      streetAddress: trimmedStreet,
      city: trimmedCity,
      state: trimmedState,
      pincode: trimmedPin,
      isDefault: shouldBeDefault,
    });
    await user.save();
    res.status(201).json({
      success: true,
      message: 'Address added successfully',
      addresses: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};

// 7. Update Address
export const updateAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const { fullName, phone, streetAddress, city, state, pincode, isDefault } = req.body;

    const trimmedName = (fullName || '').trim();
    const trimmedPhone = (phone || '').trim();
    const trimmedStreet = (streetAddress || '').trim();
    const trimmedCity = (city || '').trim();
    const trimmedState = (state || '').trim();
    const trimmedPin = (pincode || '').trim();

    if (!trimmedName || !trimmedPhone || !trimmedStreet || !trimmedCity || !trimmedState || !trimmedPin) {
      res.status(400);
      throw new Error('All address fields are required');
    }

    if (trimmedName.length < 3 || trimmedName.length > 30 || !/^[A-Za-z\s]+$/.test(trimmedName)) {
      res.status(400);
      throw new Error('Name must be between 3 and 30 characters and contain letters only');
    }

    if (!/^[6-9]\d{9}$/.test(trimmedPhone)) {
      res.status(400);
      throw new Error('Please enter a valid 10-digit mobile number (starts with 6-9)');
    }

    if (trimmedStreet.length < 5 || trimmedStreet.length > 100) {
      res.status(400);
      throw new Error('Street address must be between 5 and 100 characters');
    }

    if (trimmedCity.length < 2 || trimmedCity.length > 30 || !/^[A-Za-z\s]+$/.test(trimmedCity)) {
      res.status(400);
      throw new Error('City must be between 2 and 30 characters and contain letters only');
    }

    if (trimmedState.length < 2 || trimmedState.length > 30 || !/^[A-Za-z\s]+$/.test(trimmedState)) {
      res.status(400);
      throw new Error('State must be between 2 and 30 characters and contain letters only');
    }

    if (!/^[1-9][0-9]{5}$/.test(trimmedPin)) {
      res.status(400);
      throw new Error('Please enter a valid 6-digit postal pincode');
    }

    const user = await User.findById(req.user._id);
    const address = user.addresses.id(addressId);
    if (!address) {
      res.status(404);
      throw new Error('Address not found');
    }
    if (isDefault) {
      user.addresses.forEach((addr) => (addr.isDefault = false));
    }
    address.fullName = trimmedName;
    address.phone = trimmedPhone;
    address.streetAddress = trimmedStreet;
    address.city = trimmedCity;
    address.state = trimmedState;
    address.pincode = trimmedPin;
    if (isDefault !== undefined) address.isDefault = isDefault;

    await user.save();
    res.status(200).json({
      success: true,
      message: 'Address updated successfully',
      addresses: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};
//delete address
export const deleteAddress = async (req, res, next) => {
  try {
    const { addressId } = req.params;
    const user = await User.findById(req.user._id);
    user.addresses = user.addresses.filter((addr) => addr._id.toString() !== addressId);
    await user.save();
    res.status(200).json({
      success: true,
      message: 'delete the address successfully',
      addresses: user.addresses,
    });
  } catch (error) {
    next(error);
  }
};



// Upload profile photo directly to Cloudinary
export const uploadProfileImage = async (req, res, next) => {
  try {
    if (!req.file) {
      res.status(400);
      throw new Error('Please select an image file to upload');
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      throw new Error('User not found');
    }

    // Upload memory buffer to Cloudinary using upload_stream
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'novora_profiles',
        transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
      },
      async (error, result) => {
        if (error) {
          return next(error);
        }

        // Save Cloudinary secure URL to user profile
        user.profileImage = result.secure_url;
        await user.save();

        res.status(200).json({
          success: true,
          message: 'Profile image uploaded successfully',
          profileImage: result.secure_url,
          user: {
            _id: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            role: user.role,
            profileImage: user.profileImage,
          },
        });
      }
    );

    uploadStream.end(req.file.buffer);
  } catch (error) {
    next(error);
  }
};