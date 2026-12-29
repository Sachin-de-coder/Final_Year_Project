const jwt = require('jsonwebtoken');
const User = require('../models/User');

const verifyToken = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        message: 'Your account has been suspended. Please contact an administrator.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('verifyToken error:', error.message);
    return res.status(401).json({ message: 'Not authorized, invalid or expired token' });
  }
};

const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access denied. Required role: ${roles.join(' or ')}`,
      });
    }
    next();
  };
};

const requireVerified = (req, res, next) => {
  if ((req.user.role === 'donor' || req.user.role === 'ngo') && !req.user.isVerified) {
    return res.status(403).json({
      message: 'Account verification is pending admin approval. You cannot perform this action yet.',
    });
  }
  next();
};

const optionalVerifyToken = async (req, res, next) => {
  try {
    let token = null;
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      if (user && !user.isSuspended) {
        req.user = user;
      }
    }
  } catch (error) {
    console.warn('optionalVerifyToken ignored invalid token:', error.message);
  }
  next();
};

module.exports = { verifyToken, authorizeRoles, requireVerified, optionalVerifyToken };
