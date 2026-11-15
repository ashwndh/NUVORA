import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';

// 1. Customer / User Protection (verifies the Access Token)
export const protect = async (req, res, next) => {
  let token;

  // Check Authorization header (Bearer <token>) OR cookies
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && (req.cookies.accessToken || req.cookies.user_jwt || req.cookies.jwt)) {
    token = req.cookies.accessToken || req.cookies.user_jwt || req.cookies.jwt;
  }

  if (!token) {
    res.status(401);
    return next(new Error('Access token required. Please login.'));
  }

    try {
    // Verifies with JWT_SECRET (for cookies) or ACCESS_TOKEN_SECRET (for Bearer tokens)
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (e) {
      decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET || process.env.JWT_SECRET);
    }
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      res.status(401);
      return next(new Error('User not found'));
    }
    if (user.isBlocked) {
      res.status(403);
      return next(new Error('You are blocked'));
    }

    req.user = user;
    next();
  } catch (error) {
    // If expired, returning 401 tells Axios to automatically call /refresh-token
    res.status(401);
    return next(new Error('Access token expired or invalid'));
  }
};

// 2. Admin Console Protection (verifies Access Token + Admin role)
export const adminProtect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.cookies && (req.cookies.accessToken || req.cookies.admin_jwt || req.cookies.jwt)) {
    token = req.cookies.accessToken || req.cookies.admin_jwt || req.cookies.jwt;
  }

  if (!token) {
    res.status(401);
    return next(new Error('Admin access token required.'));
  }

  try {
    // Verifies with JWT_SECRET (for admin_jwt cookie) or ACCESS_TOKEN_SECRET
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (e) {
      decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET || process.env.JWT_SECRET);
    }
    const user = await User.findById(decoded.userId).select('-password');
    if (!user || user.role !== 'admin') {
      res.status(403);
      return next(new Error('Not authorized as admin'));
    }
    if (user.isBlocked) {
      res.status(403);
      return next(new Error('Your admin account has been blocked'));
    }

    req.user = user;
    next();
  } catch (error) {
    res.status(401);
    return next(new Error('Admin token expired or invalid'));
  }
};

export const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403);
    return next(new Error('Not authorized as admin'));
  }
};

