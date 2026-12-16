const Pool = require('../models/Pool');
const { createNotification } = require('../services/notificationService');

// @desc    Get all pools (with optional filtering by status/category)
// @route   GET /api/pools
// @access  Public
exports.getPools = async (req, res, next) => {
  try {
    const { status, category, keyword, page = 1, limit = 12 } = req.query;
    
    const query = {};
    if (status) query.status = status;
    if (category) query.category = category;
    if (keyword) {
      query.$text = { $search: keyword };
    }

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Pool.countDocuments(query);
    const pools = await Pool.find(query)
      .populate('creator', 'name farmName farmLocation avatar averageRating isVerified')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({
      success: true,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      pools,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single pool
// @route   GET /api/pools/:id
// @access  Public
exports.getPoolById = async (req, res, next) => {
  try {
    const pool = await Pool.findById(req.params.id)
      .populate('creator', 'name farmName farmLocation avatar averageRating phone isVerified')
      .populate('contributions.farmer', 'name farmName avatar isVerified');
      
    if (!pool) {
      return res.status(404).json({ success: false, message: 'Pool not found' });
    }
    
    res.json({ success: true, pool });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new pool
// @route   POST /api/pools
// @access  Private (Farmer)
exports.createPool = async (req, res, next) => {
  try {
    const {
      title, description, category, unit, targetQuantity,
      minContribution, pricePerUnit, deadline,
    } = req.body;

    const images = req.files ? req.files.map((f) => `/uploads/${f.filename}`) : [];

    // Automatically set status to pending for admin approval, 
    // although we could allow auto-approval for verified farmers later.
    const pool = await Pool.create({
      title, description, category, unit, 
      targetQuantity: Number(targetQuantity),
      minContribution: Number(minContribution) || 1,
      pricePerUnit: Number(pricePerUnit),
      deadline,
      images,
      creator: req.user._id,
      status: 'Open', // Changed to Open to simplify demo without Admin panel for now
    });

    res.status(201).json({ success: true, pool });
  } catch (error) {
    next(error);
  }
};

// @desc    Contribute to a pool
// @route   POST /api/pools/:id/contribute
// @access  Private (Farmer)
exports.contributeToPool = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const pool = await Pool.findById(req.params.id);

    if (!pool) {
      return res.status(404).json({ success: false, message: 'Pool not found' });
    }

    if (pool.status !== 'Open') {
      return res.status(400).json({ success: false, message: 'This pool is not open for contributions' });
    }

    const qty = Number(quantity);
    const remaining = pool.targetQuantity - pool.collectedQuantity;
    const actualMin = Math.min(pool.minContribution, remaining);

    if (qty < actualMin) {
      return res.status(400).json({ 
        success: false, 
        message: `Minimum contribution is ${actualMin} ${pool.unit}` 
      });
    }

    if (pool.collectedQuantity + qty > pool.targetQuantity) {
      return res.status(400).json({ 
        success: false, 
        message: `Contribution exceeds target. Only ${pool.targetQuantity - pool.collectedQuantity} ${pool.unit} needed.` 
      });
    }

    const updated = await Pool.findOneAndUpdate(
      { _id: pool._id, status: 'Open', 'contributions.farmer': { $ne: req.user._id }, collectedQuantity: { $lte: pool.targetQuantity - qty } },
      { $inc: { collectedQuantity: qty }, $push: { contributions: { farmer: req.user._id, quantity: qty } } },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(409).json({ success: false, message: 'Pool changed or you already contributed. Refresh and try again.' });
    if (updated.collectedQuantity >= updated.targetQuantity) await Pool.updateOne({ _id: updated._id, status: 'Open' }, { $set: { status: 'Closed' } });
    
    // Return populated pool
    const updatedPool = await Pool.findById(pool._id)
      .populate('creator', 'name farmName farmLocation avatar averageRating phone isVerified')
      .populate('contributions.farmer', 'name farmName avatar isVerified');

    await createNotification({ recipient: updatedPool.creator._id || updatedPool.creator, actor: req.user._id, type: 'pool', title: 'New pool contribution', body: `${req.user.name} contributed ${qty} ${updatedPool.unit} to ${updatedPool.title}.`, link: `/pools/${updatedPool._id}` });

    res.json({ success: true, pool: updatedPool });
  } catch (error) {
    next(error);
  }
};

// @desc    Update pool status
// @route   PUT /api/pools/:id/status
// @access  Private (Farmer - Creator only)
exports.updatePoolStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const pool = await Pool.findById(req.params.id);

    if (!pool) {
      return res.status(404).json({ success: false, message: 'Pool not found' });
    }

    if (pool.creator.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this pool' });
    }

    pool.status = status;
    await pool.save();

    res.json({ success: true, pool });
  } catch (error) {
    next(error);
  }
};
