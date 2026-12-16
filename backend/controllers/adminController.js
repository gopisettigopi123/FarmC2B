const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Pool = require('../models/Pool');
const { createNotification } = require('../services/notificationService');

exports.getOverview = async (req, res, next) => {
  try {
    const [users, farmersPending, products, orders, pools, reports] = await Promise.all([
      User.countDocuments(), User.countDocuments({ role: 'farmer', verificationStatus: 'pending' }),
      Product.countDocuments(), Order.countDocuments(), Pool.countDocuments(),
      User.countDocuments({ 'reports.0': { $exists: true } }),
    ]);
    res.json({ success: true, stats: { users, farmersPending, products, orders, pools, reports } });
  } catch (error) { next(error); }
};

exports.listUsers = async (req, res, next) => {
  try {
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Number(req.query.limit) || 25, 100);
    const query = req.query.role ? { role: req.query.role } : {};
    if (req.query.verificationStatus) query.verificationStatus = req.query.verificationStatus;
    const users = await User.find(query).select('-password').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean();
    res.json({ success: true, users, page });
  } catch (error) { next(error); }
};

exports.updateUser = async (req, res, next) => {
  try {
    const { isActive, verificationStatus } = req.body;
    const updates = {};
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (['pending', 'approved', 'rejected'].includes(verificationStatus)) {
      updates.verificationStatus = verificationStatus;
      updates.isVerified = verificationStatus === 'approved';
    }
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (updates.verificationStatus) await createNotification({ recipient: user._id, type: 'verification', title: 'Verification updated', body: `Your verification is ${updates.verificationStatus}.`, link: '/profile' });
    res.json({ success: true, user });
  } catch (error) { next(error); }
};

exports.moderateProduct = async (req, res, next) => {
  try {
    const { isAvailable } = req.body;
    if (typeof isAvailable !== 'boolean') return res.status(400).json({ success: false, message: 'isAvailable must be boolean' });
    const product = await Product.findByIdAndUpdate(req.params.id, { isAvailable }, { new: true });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
    await createNotification({ recipient: product.farmer, type: 'system', title: 'Product moderation update', body: `${product.name} is now ${isAvailable ? 'active' : 'paused'}.`, link: `/products/${product._id}` });
    res.json({ success: true, product });
  } catch (error) { next(error); }
};

exports.listActivity = async (req, res, next) => {
  try {
    const [orders, pools] = await Promise.all([
      Order.find().populate('buyer farmer', 'name email farmName').sort({ createdAt: -1 }).limit(20).lean(),
      Pool.find().populate('creator', 'name farmName').sort({ createdAt: -1 }).limit(20).lean(),
    ]);
    res.json({ success: true, orders, pools });
  } catch (error) { next(error); }
};
