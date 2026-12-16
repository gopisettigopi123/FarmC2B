const jwt = require('jsonwebtoken');
const User = require('../models/User');
const crypto = require('crypto');
const { sendPasswordResetOtp } = require('../services/emailService');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
};

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role, phone, farmName, farmLocation, farmDescription } = req.body;

    if (role && !['buyer', 'farmer'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Registration role must be buyer or farmer' });
    }

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'Email already registered' });
    }

    const assignedRole = role || 'buyer';
    const userData = { name, email, password, role: assignedRole, phone };
    if (assignedRole === 'farmer') {
      userData.farmName = farmName;
      userData.farmLocation = farmLocation;
      userData.farmDescription = farmDescription;
    }

    const user = await User.create(userData);
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        farmName: user.farmName,
        farmLocation: user.farmLocation,
        avatar: user.avatar,
        isVerified: user.isVerified,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account deactivated. Contact support.' });
    }

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        farmName: user.farmName,
        farmLocation: user.farmLocation,
        avatar: user.avatar,
        isVerified: user.isVerified,
        averageRating: user.averageRating,
        totalReviews: user.totalReviews,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
exports.updateProfile = async (req, res, next) => {
  try {
    const allowedFields = ['name', 'phone', 'farmName', 'farmLocation', 'farmDescription', 'address'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    if (req.file) {
      updates.avatar = `/uploads/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    next(error);
  }
};

exports.requestPasswordReset = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ success: false, message: 'Enter a valid email address' });
    const user = await User.findOne({ email }).select('+passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetOtpAttempts');
    if (!user) return res.json({ success: true, message: 'If the account exists, a reset code has been sent.' });
    const otp = crypto.randomInt(100000, 1000000).toString();
    user.passwordResetOtpHash = crypto.createHash('sha256').update(otp).digest('hex');
    user.passwordResetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    user.passwordResetOtpAttempts = 0;
    await user.save({ validateBeforeSave: false });
    try { await sendPasswordResetOtp(user.email, otp); } catch (emailError) {
      user.passwordResetOtpHash = undefined; user.passwordResetOtpExpiresAt = undefined; user.passwordResetOtpAttempts = 0;
      await user.save({ validateBeforeSave: false });
      throw emailError;
    }
    res.json({ success: true, message: 'If the account exists, a reset code has been sent.' });
  } catch (error) { next(error); }
};

exports.resetPasswordWithOtp = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const otp = String(req.body.otp || '').trim();
    const newPassword = String(req.body.newPassword || '');
    if (!/^\d{6}$/.test(otp) || newPassword.length < 8) return res.status(400).json({ success: false, message: 'Enter a 6-digit code and password of at least 8 characters' });
    const user = await User.findOne({ email }).select('+passwordResetOtpHash +passwordResetOtpExpiresAt +passwordResetOtpAttempts');
    const invalid = !user || !user.passwordResetOtpHash || !user.passwordResetOtpExpiresAt || user.passwordResetOtpExpiresAt < new Date() || user.passwordResetOtpAttempts >= 5;
    if (invalid) return res.status(400).json({ success: false, message: 'Invalid or expired reset code' });
    const otpHash = crypto.createHash('sha256').update(otp).digest('hex');
    if (otpHash !== user.passwordResetOtpHash) {
      user.passwordResetOtpAttempts += 1;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ success: false, message: 'Invalid or expired reset code' });
    }
    user.password = newPassword;
    user.passwordResetOtpHash = undefined; user.passwordResetOtpExpiresAt = undefined; user.passwordResetOtpAttempts = 0;
    await user.save();
    res.json({ success: true, message: 'Password reset successfully. You can now log in.' });
  } catch (error) { next(error); }
};
// @desc    Save a seller (For buyers)
// @route   POST /api/auth/save-seller/:sellerId
// @access  Private
exports.saveSeller = async (req, res, next) => {
  try {
    const { sellerId } = req.params;
    if (req.user.role === 'farmer') {
      return res.status(403).json({ success: false, message: 'Farmers cannot save sellers' });
    }
    const user = await User.findById(req.user._id);
    if (!user.savedSellers.includes(sellerId)) {
      user.savedSellers.push(sellerId);
      await user.save();
    }
    res.json({ success: true, message: 'Seller saved successfully', savedSellers: user.savedSellers });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a saved seller
// @route   DELETE /api/auth/remove-seller/:sellerId
// @access  Private
exports.removeSavedSeller = async (req, res, next) => {
  try {
    const { sellerId } = req.params;
    const user = await User.findById(req.user._id);
    user.savedSellers = user.savedSellers.filter(id => id.toString() !== sellerId);
    await user.save();
    res.json({ success: true, message: 'Seller removed', savedSellers: user.savedSellers });
  } catch (error) {
    next(error);
  }
};

// @desc    Get saved sellers
// @route   GET /api/auth/saved-sellers
// @access  Private
exports.getSavedSellers = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'savedSellers',
      select: 'name farmName farmLocation averageRating totalReviews avatar isVerified email phone',
    });
    res.json({ success: true, savedSellers: user.savedSellers });
  } catch (error) {
    next(error);
  }
};

// @desc    Save a customer (For farmers)
// @route   POST /api/auth/save-customer/:customerId
// @access  Private
exports.saveCustomer = async (req, res, next) => {
  try {
    const { customerId } = req.params;
    if (req.user.role !== 'farmer') {
      return res.status(403).json({ success: false, message: 'Only farmers can save customers' });
    }
    const user = await User.findById(req.user._id);
    if (!user.savedCustomers.includes(customerId)) {
      user.savedCustomers.push(customerId);
      await user.save();
    }
    res.json({ success: true, message: 'Customer saved successfully', savedCustomers: user.savedCustomers });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a saved customer
// @route   DELETE /api/auth/remove-customer/:customerId
// @access  Private
exports.removeSavedCustomer = async (req, res, next) => {
  try {
    const { customerId } = req.params;
    const user = await User.findById(req.user._id);
    user.savedCustomers = user.savedCustomers.filter(id => id.toString() !== customerId);
    await user.save();
    res.json({ success: true, message: 'Customer removed', savedCustomers: user.savedCustomers });
  } catch (error) {
    next(error);
  }
};

// @desc    Get saved customers
// @route   GET /api/auth/saved-customers
// @access  Private
exports.getSavedCustomers = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'savedCustomers',
      select: 'name email phone avatar address isActive',
    });
    res.json({ success: true, savedCustomers: user.savedCustomers });
  } catch (error) {
    next(error);
  }
};
