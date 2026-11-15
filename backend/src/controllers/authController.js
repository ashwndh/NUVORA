import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import OTP from "../models/otpModel.js";
import { sendOtpEmail } from "../services/emailService.js";
import { generateToken, generateAccessToken } from "../utils/generateToken.js";
//function of creating 6 digit otp
const generateOtpNumber=()=>{
    return Math.floor(100000+Math.random()*900000).toString();
};

//1.otp for signup

export const sendSignupOtp=async(req,res,next)=>{
    try{
        const {email}=req.body;

        if(!email){
            res.status(400);
            throw new Error('Email required')
        }

        // checking the email is existing
        const existingUser =await User.findOne({email});
        if(existingUser){
            res.status(400);
            throw new Error('email already exist')
        }
        const otp=generateOtpNumber();
        //OTP shows in terminal
        console.log(` SIGNUP OTP FOR ${email}: ${otp}`);

        //change old otp
        await OTP.deleteMany({email,type:'signup'});
        await OTP.create({email,otp,type:'signup'});


        //otp send through email
        await sendOtpEmail(email,otp,'Signup Verification')

        res.status(200).json({
            success:true,
            message:'otp sent successfully(expires in 5 minutes)',
        });
    }catch(error){
        next(error);
    }

};

// 2. verify the otp and completing the registration
export const verifySignupOtp = async (req, res, next) => {
  try {
    const { name, email, phone, password, otp } = req.body;

    if (!name?.trim() || !email?.trim() || !password || !otp?.trim()) {
      res.status(400);
      throw new Error('Please fill in all required fields (no empty spaces allowed)');
    }

      if (name.trim().length < 3 || name.trim().length > 50 || !/^[A-Za-z\s]+$/.test(name.trim())) {
      res.status(400);
      throw new Error('Name must be between 3 and 50 letters with no numbers or symbols');
    }

    // Phone check
    if (phone && !/^[6-9]\d{9}$/.test(phone.trim())) {
      res.status(400);
      throw new Error('Please enter a valid 10-digit phone number');
    }
        // Email length check
    if (email.trim().length > 64) {
      res.status(400);
      throw new Error('Email cannot exceed 64 characters');
    }

    // Password strength check
    if (/\s/.test(password)) {
      res.status(400);
      throw new Error('Password cannot contain spaces');
    }

        if (password.length > 32) {
      res.status(400);
      throw new Error('Password cannot exceed 32 characters');
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{6,}$/;
    if (!passwordRegex.test(password)) {
      res.status(400);
      throw new Error('Password must be at least 6 characters and contain uppercase, lowercase, number, and a special character');
    }

    // checking the otp
    const otpRecord = await OTP.findOne({ email, otp, type: 'signup' });
    if (!otpRecord) {
      res.status(400);
      throw new Error('Invalid or expired OTP');
    }

    // create new user
    const user = await User.create({
      name: name.trim(),
      email: email.trim(),
      phone: phone ? phone.trim() : '',
      password,
      isVerified: true,
    });

    // delete used otp
    await OTP.deleteOne({ _id: otpRecord._id });

    // generate token
    generateToken(res, user._id, 'user_jwt');
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        hasPassword: Boolean(user.password),
      },
    });
  } catch (error) {
    next(error);
  }
};
//3.resend OTP
export const resendOtp=async(req,res,next)=>{
    try{
        const{email,type='signup'}=req.body;
        if(!email){
            res.status(400);
            throw new Error('email required')

        }

const otp=generateOtpNumber();

await OTP.deleteMany({email,type});
await OTP.create({email,otp,type});

await sendOtpEmail(email,otp,`${type} Resend`);

res.status(200).json({
    success:true,
    message:'send a new otp',
})

    }catch(error){
        next(error);
    }
}

//4.user/admin login
export const loginUser=async (req,res,next)=>{
    try{
        const{email,password}=req.body;
        if(!email || !password){
            res.status(400);
            throw new Error('email and password required')
        }
        const user=await User.findOne({email});

        if(!user){
            res.status(401)
            throw new Error('invalid email or password');
        }

             if (!user.password) {
       res.status(400);
       throw new Error('This account was created with Google. Please use Continue with Google.');
     }
     
        //checking password is correct
        const isMatch=await user.matchPassword(password);
        if(!isMatch){
            res.status(401);
            throw new Error('invalid password or password')
        }

        //checking the it is a blocked user
        if(user.isBlocked){
            res.status(403)
            throw new Error('you are blocked by admin')
        }

        

        // Generate role-specific token (admin_jwt for admin, user_jwt for customer)
        const cookieName = user.role === 'admin' ? 'admin_jwt' : 'user_jwt';
        generateToken(res, user._id, cookieName);
        res.status(200).json({
             success: true,
      message: 'login successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        profileImage: user.profileImage,
        hasPassword: Boolean(user.password),
      },
        })



    }catch(error){
        next(error)
    }
};

//logOut

export const logoutUser = async (req, res) => {
  res.cookie('user_jwt', '', { httpOnly: true, expires: new Date(0) });
  res.cookie('jwt', '', { httpOnly: true, expires: new Date(0) });

  res.status(200).json({
    success: true,
    message: 'successfully logged out',
  });
};


export const forgotPasswordSendOtp = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400);
      throw new Error('Email is required');
    }

    const cleanEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });

    if (!user) {
      res.status(404);
      throw new Error('No account found with this email address');
    }

    // Google accounts cannot reset password
    if (!user.password) {
      res.status(400);
      throw new Error('This account was created with Google and does not have a password.');
    }

    const otp = generateOtpNumber();

    await OTP.deleteMany({ email: cleanEmail, type: 'forgot_password' });
    await OTP.create({ email: cleanEmail, otp, type: 'forgot_password' });

    await sendOtpEmail(cleanEmail, otp, 'Password Reset');

    res.status(200).json({
      success: true,
      message: 'Recovery OTP sent to your email',
    });
  } catch (error) {
    next(error);
  }
};

// 6b. Verify OTP step before resetting password
export const forgotPasswordVerifyOtp = async (req, res, next) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      res.status(400);
      throw new Error('Please enter the OTP');
    }

    const otpRecord = await OTP.findOne({ email, otp, type: 'forgot_password' });
    if (!otpRecord) {
      res.status(400);
      throw new Error('Invalid or expired OTP');
    }

    res.status(200).json({
      success: true,
      message: 'OTP verified successfully',
    });
  } catch (error) {
    next(error);
  }
};

//7.password changing using otp verifcation in forgot password
export const forgotPasswordReset=async(req,res,next)=>{
    try{
        const {email,otp,newPassword}=req.body;
        if(!email || !otp || !newPassword){
            res.status(400);
            throw new Error('enter all field')
        }

        const otpRecord=await OTP.findOne({email,otp,type:'forgot_password'});

        if(!otpRecord){
            res.status(400);
            throw new Error('invalid otp')
        }

                 const user=await User.findOne({email});
        if(!user){
            res.status(404);
            throw new Error('user not found')
        }

        // Validate new password (no spaces, 6 to 32 chars, strong pattern)
        if (/\s/.test(newPassword)) {
          res.status(400);
          throw new Error('Password cannot contain spaces');
        }

        if (newPassword.length < 6 || newPassword.length > 32) {
          res.status(400);
          throw new Error('Password must be between 6 and 32 characters');
        }

        const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>_\-]).{6,}$/;
        if (!passwordRegex.test(newPassword)) {
          res.status(400);
          throw new Error('Password must contain uppercase, lowercase, number, and a special character');
        }
                // Disallow setting the same password as current
        if (user.password) {
          const isSamePassword = await user.matchPassword(newPassword);
          if (isSamePassword) {
            res.status(400);
            throw new Error('New password cannot be the same as current password');
          }
        }

        //update the new password
        user.password=newPassword;
        await user.save();

        await OTP.deleteOne({_id:otpRecord._id});

        res.status(200).json({
            success:true,
            message:'password successfully changed',
        });

    }catch(error){
        next(error)
    }
}
// 8. Google Single Sign-On (Login / Signup)
export const googleAuth = async (req, res, next) => {
  try {
    const { name, email, googleId, profileImage } = req.body;

    if (!email) {
      res.status(400);
      throw new Error('Google email is required');
    }

    // Check if user already exists with this email or googleId
    let user = await User.findOne({ $or: [{ email }, { googleId }] });

    if (user) {
      // If user is blocked by admin
      if (user.isBlocked) {
        res.status(403);
        throw new Error('Your account has been blocked by admin');
      }

      // Link googleId if not previously linked
      if (!user.googleId) {
        user.googleId = googleId;
        if (!user.profileImage && profileImage) user.profileImage = profileImage;
        await user.save();
      }
    } else {
      // Create new user automatically from Google data
      user = await User.create({
        name: name || email.split('@')[0],
        email,
        googleId,
        profileImage: profileImage || '',
        isVerified: true, // Google emails are already verified
      });
    }

    // Generate JWT cookie
    const cookieName = user.role === 'admin' ? 'admin_jwt' : 'user_jwt';
    generateToken(res, user._id, cookieName);
    res.status(200).json({
      success: true,
      message: 'Signed in with Google successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        role: user.role,
        profileImage: user.profileImage,
        hasPassword: Boolean(user.password),
      },
    });
  } catch (error) {
    next(error);
  }
};
//for refreshing access token
export const refreshAccessToken = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return res.status(401).json({ message: 'No refresh token provided' });
  }

  try {
    // Verify the Refresh Token with the refresh secret
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
    
    // Find user to ensure they still exist and are not blocked
    const user = await User.findById(decoded.userId);
    if (!user || user.isBlocked) {
      return res.status(403).json({ message: 'User not authorized' });
    }

    // Generate a new 15-minute Access Token
    const newAccessToken = generateAccessToken(user._id);

    res.status(200).json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error) {
    return res.status(403).json({ message: 'Invalid or expired refresh token' });
  }
};