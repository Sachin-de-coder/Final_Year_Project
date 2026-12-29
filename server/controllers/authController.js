const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { uploadFile } = require('../config/cloudinary');

const cookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

const generateToken = (id) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not configured on the server');
  }
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const formatUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  streetAddress: user.streetAddress,
  landmark: user.landmark,
  city: user.city,
  state: user.state,
  pincode: user.pincode,
  currentLocation: user.currentLocation,
  isVerified: user.isVerified,
  verificationDocUrl: user.verificationDocUrl,
  verificationStatus: user.verificationStatus,
  isSuspended: user.isSuspended,
  points: user.points,
  deliveriesCompleted: user.deliveriesCompleted,
  mealsTransported: user.mealsTransported,
  rating: user.rating,
  subscriptionPlan: user.subscriptionPlan || 'free',
  subscriptionExpiresAt: user.subscriptionExpiresAt || null,
  createdAt: user.createdAt,
});

// @desc    Register a new user
// @route   POST /api/auth/register
const register = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      role,
      phone,
      streetAddress,
      landmark,
      city,
      state,
      pincode,
      lat,
      lng,
    } = req.body;

    if (!name || !email || !password || !role || !phone) {
      return res
        .status(400)
        .json({ message: 'Name, email, password, role, and 10-digit mobile number are required' });
    }

    if (!['donor', 'ngo', 'volunteer', 'compost_partner'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role selected for registration' });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json({ message: 'An account with this email already exists' });
    }

    let verificationDocUrl = '';
    if (req.file) {
      verificationDocUrl = await uploadFile(req.file, 'smart-food-waste/docs');
    }

    const isAutoVerified = role === 'volunteer' || role === 'compost_partner';
    const parsedLat = lat ? parseFloat(lat) : null;
    const parsedLng = lng ? parseFloat(lng) : null;

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role,
      phone: phone.trim(),
      streetAddress: streetAddress || '',
      landmark: landmark || '',
      city: city || '',
      state: state || '',
      pincode: pincode || '',
      currentLocation: {
        lat: Number.isNaN(parsedLat) ? null : parsedLat,
        lng: Number.isNaN(parsedLng) ? null : parsedLng,
        updatedAt: parsedLat && parsedLng ? new Date() : null,
      },
      isVerified: isAutoVerified,
      verificationStatus: isAutoVerified ? 'approved' : 'pending',
      verificationDocUrl,
    });

    const token = generateToken(user._id);
    res.cookie('token', token, cookieOptions());

    res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error('Register error:', error.message, '\n', error.stack);
    res.status(500).json({ message: error.message || 'Server error during registration' });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isSuspended) {
      return res.status(403).json({
        message: 'Your account has been suspended. Contact an administrator.',
      });
    }

    const token = generateToken(user._id);
    res.cookie('token', token, cookieOptions());

    res.json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    console.error('Login error:', error.message, '\n', error.stack);
    res.status(500).json({
      message:
        process.env.NODE_ENV === 'production'
          ? 'Login service error. Please check server logs or try again.'
          : error.message || 'Server error during login',
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ user: formatUser(req.user) });
};

// @desc    Update user profile, structured address & live GPS
// @route   PUT /api/auth/profile
const updateProfile = async (req, res) => {
  try {
    const { name, phone, streetAddress, landmark, city, state, pincode, lat, lng } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone.trim();
    if (streetAddress !== undefined) user.streetAddress = streetAddress;
    if (landmark !== undefined) user.landmark = landmark;
    if (city !== undefined) user.city = city;
    if (state !== undefined) user.state = state;
    if (pincode !== undefined) user.pincode = pincode;

    if (lat !== undefined && lng !== undefined && lat !== null && lng !== null) {
      const parsedLat = parseFloat(lat);
      const parsedLng = parseFloat(lng);
      if (!Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)) {
        user.currentLocation = {
          lat: parsedLat,
          lng: parsedLng,
          updatedAt: new Date(),
        };
      }
    }

    await user.save();
    res.json({ user: formatUser(user), message: 'Profile and address updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update profile' });
  }
};

// @desc    Logout user & clear auth cookie
// @route   POST /api/auth/logout
const logout = (req, res) => {
  const isProd = process.env.NODE_ENV === 'production';
  res.clearCookie('token', {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
  });
  res.json({ message: 'Logged out successfully' });
};

module.exports = { register, login, logout, getMe, updateProfile };
