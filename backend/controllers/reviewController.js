const Review = require('../models/Review');
const Order = require('../models/Order');
const User = require('../models/User');
const mongoose = require('mongoose');

// @desc    Create review
// @route   POST /api/reviews
// @access  Private (Buyer)
exports.createReview = async (req, res, next) => {
  try {
    const { farmerId, productId, orderId, rating, comment, title } = req.body;

    if (
      !mongoose.isValidObjectId(orderId) ||
      !mongoose.isValidObjectId(productId) ||
      !mongoose.isValidObjectId(farmerId)
    ) {
      return res.status(400).json({ success: false, message: 'A valid order, product, and farmer are required' });
    }

    // Verify the order belongs to this buyer and is delivered
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    if (order.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    if (order.status !== 'Delivered') {
      return res.status(400).json({ success: false, message: 'Can only review after delivery' });
    }

    const purchasedItem = order.items.find((item) => item.product.toString() === productId.toString());
    if (!purchasedItem) {
      return res.status(400).json({ success: false, message: 'The reviewed product was not part of this order' });
    }
    const actualFarmerId = purchasedItem.farmer || order.farmer;
    if (actualFarmerId.toString() !== farmerId.toString()) {
      return res.status(400).json({ success: false, message: 'The farmer does not match the purchased product' });
    }
    const farmer = await User.findById(actualFarmerId).select('role');
    if (!farmer || farmer.role !== 'farmer') {
      return res.status(400).json({ success: false, message: 'Reviews can only be submitted for a farmer' });
    }

    // Check duplicate review
    const existing = await Review.findOne({
      reviewer: req.user._id,
      order: orderId,
      product: productId,
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this order' });
    }

    const review = await Review.create({
      reviewer: req.user._id,
      farmer: actualFarmerId,
      product: productId,
      order: orderId,
      rating,
      comment,
      title,
    });

    await review.populate('reviewer', 'name avatar');
    res.status(201).json({ success: true, review });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reviews for a farmer
// @route   GET /api/reviews/farmer/:farmerId
// @access  Public
exports.getFarmerReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const total = await Review.countDocuments({ farmer: req.params.farmerId });
    const reviews = await Review.find({ farmer: req.params.farmerId })
      .populate('reviewer', 'name avatar')
      .populate('product', 'name images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, total, reviews });
  } catch (error) {
    next(error);
  }
};

// @desc    Get farmer profile (public)
// @route   GET /api/reviews/farmer-profile/:farmerId
// @access  Public
exports.getFarmerProfile = async (req, res, next) => {
  try {
    const farmer = await User.findById(req.params.farmerId).select(
      'name farmName farmLocation farmDescription avatar averageRating totalReviews phone isVerified createdAt role'
    );
    if (!farmer || farmer.role !== 'farmer') {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }
    res.json({ success: true, farmer });
  } catch (error) {
    next(error);
  }
};
// @desc    Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
exports.getProductReviews = async (req, res, next) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const total = await Review.countDocuments({ product: req.params.productId });
    const reviews = await Review.find({ product: req.params.productId })
      .populate('reviewer', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, total, reviews });
  } catch (error) {
    next(error);
  }
};
