import jwt from 'jsonwebtoken';
import User from '../models/userModel.js';

// Customer / User Protection (checks user_jwt)
export const protect = async (req, res, next) => {
  let token;

  if (req.cookies && (req.cookies.user_jwt || req.cookies.jwt)) {
    token = req.cookies.user_jwt || req.cookies.jwt;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    return next(new Error('Please login to access this page'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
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
    res.status(401);
    return next(new Error('Not authorized'));
  }
};

// Admin Console Protection (checks admin_jwt)
export const adminProtect = async (req, res, next) => {
  let token;

  if (req.cookies && (req.cookies.admin_jwt || req.cookies.jwt)) {
    token = req.cookies.admin_jwt || req.cookies.jwt;
  } else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    res.status(401);
    return next(new Error('Please login as admin'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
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
    return next(new Error('Not authorized as admin'));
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