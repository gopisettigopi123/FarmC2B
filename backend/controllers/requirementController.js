const mongoose = require('mongoose');
const Requirement = require('../models/Requirement');
const Quotation = require('../models/Quotation');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.getRequirements = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const query = { status: 'open', expiresAt: { $gt: new Date() } };

    if (req.query.state) query['location.state'] = req.query.state;
    if (req.query.district) query['location.district'] = req.query.district;
    if (req.query.category) query.category = req.query.category;
    if (req.query.crop) query.cropName = { $regex: escapeRegex(String(req.query.crop).slice(0, 100)), $options: 'i' };

    const [total, requirements] = await Promise.all([
      Requirement.countDocuments(query),
      Requirement.find(query)
        .populate('buyer', 'name')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
    ]);

    res.json({ success: true, total, page, pages: Math.ceil(total / limit), requirements });
  } catch (error) {
    next(error);
  }
};

exports.getRequirement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Requirement not found' });
    }

    const requirement = await Requirement.findById(req.params.id).populate('buyer', 'name');
    if (!requirement) return res.status(404).json({ success: false, message: 'Requirement not found' });

    if (requirement.status === 'open' && requirement.expiresAt <= new Date()) {
      requirement.status = 'expired';
      await requirement.save();
    }

    res.json({ success: true, requirement });
  } catch (error) {
    next(error);
  }
};

exports.createRequirement = async (req, res, next) => {
  try {
    const {
      cropName,
      category,
      variety,
      quantity,
      unit,
      expectedPrice,
      qualityRequirements,
      location,
      deliveryDate,
      expiresAt,
    } = req.body;

    if (
      !Number.isFinite(quantity) ||
      quantity < 1 ||
      !Number.isFinite(expectedPrice) ||
      expectedPrice <= 0 ||
      !Number.isFinite(quantity * expectedPrice) ||
      quantity * expectedPrice > Number.MAX_SAFE_INTEGER
    ) {
      return res.status(400).json({ success: false, message: 'Enter a valid quantity and expected price' });
    }
    if (
      !location ||
      typeof location.state !== 'string' ||
      typeof location.district !== 'string' ||
      !location.state.trim() ||
      !location.district.trim()
    ) {
      return res.status(400).json({ success: false, message: 'State and district are required' });
    }

    const delivery = new Date(deliveryDate);
    const expiry = expiresAt ? new Date(expiresAt) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    if (!Number.isFinite(delivery.getTime()) || delivery <= new Date()) {
      return res.status(400).json({ success: false, message: 'Delivery date must be in the future' });
    }
    if (!Number.isFinite(expiry.getTime()) || expiry <= new Date() || expiry > new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)) {
      return res.status(400).json({ success: false, message: 'Requirement expiry must be within the next 60 days' });
    }

    const requirement = await Requirement.create({
      buyer: req.user._id,
      cropName,
      category,
      variety,
      quantity,
      unit,
      expectedPrice,
      qualityRequirements,
      location,
      deliveryDate: delivery,
      expiresAt: expiry,
    });

    await requirement.populate('buyer', 'name');
    res.status(201).json({ success: true, requirement });
  } catch (error) {
    next(error);
  }
};

exports.closeRequirement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Requirement not found' });
    }
    const requirement = await Requirement.findById(req.params.id);
    if (!requirement) return res.status(404).json({ success: false, message: 'Requirement not found' });
    if (requirement.buyer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Only the buyer can close this requirement' });
    }
    if (requirement.status !== 'open') {
      return res.status(409).json({ success: false, message: 'Only open requirements can be closed' });
    }

    requirement.status = 'closed';
    await requirement.save();
    res.json({ success: true, requirement });
  } catch (error) {
    next(error);
  }
};

exports.getRequirementQuotations = async (req, res, next) => {
  try {
    const requirement = await Requirement.findById(req.params.id);
    if (!requirement) return res.status(404).json({ success: false, message: 'Requirement not found' });

    const isBuyer = requirement.buyer.toString() === req.user._id.toString();
    if (!isBuyer && req.user.role !== 'farmer') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const query = { requirement: requirement._id };
    if (!isBuyer) query.farmer = req.user._id;
    const quotations = await Quotation.find(query)
      .populate('buyer', 'name')
      .populate('farmer', 'name farmName')
      .populate('currentOfferBy', 'name role')
      .sort({ updatedAt: -1 });

    res.json({ success: true, quotations });
  } catch (error) {
    next(error);
  }
};
