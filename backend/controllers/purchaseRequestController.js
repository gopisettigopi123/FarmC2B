const mongoose = require('mongoose');
const Product = require('../models/Product');
const PurchaseRequest = require('../models/PurchaseRequest');
const { createNotification } = require('../services/notificationService');

const ACTIVE_STATUSES = ['Submitted', 'Under Review', 'Negotiating', 'Offer Accepted'];

exports.createPurchaseRequests = async (req, res, next) => {
  try {
    const { items, deliveryAddress, preferredDeliveryDate, qualityRequirements, additionalRequirements } = req.body;
    const idempotencyKey = req.get('Idempotency-Key');
    if (!Array.isArray(items) || items.length === 0) return res.status(400).json({ success: false, message: 'At least one product is required' });
    if (!deliveryAddress || !deliveryAddress.name || !deliveryAddress.phone || !deliveryAddress.street || !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.pincode) return res.status(400).json({ success: false, message: 'Complete delivery address is required' });
    if (preferredDeliveryDate && new Date(preferredDeliveryDate) <= new Date()) return res.status(400).json({ success: false, message: 'Preferred delivery date must be in the future' });
    if (idempotencyKey) {
      const existing = await PurchaseRequest.findOne({ buyer: req.user._id, idempotencyKey });
      if (existing) return res.status(200).json({ success: true, requests: [existing], replayed: true });
    }

    const productIds = items.map((item) => item.product);
    if (productIds.some((id) => !mongoose.isValidObjectId(id))) return res.status(400).json({ success: false, message: 'Invalid product in request' });
    const products = await Product.find({ _id: { $in: productIds }, isAvailable: true, quantity: { $gt: 0 } }).populate('farmer', 'name farmName');
    const productsById = new Map(products.map((product) => [product._id.toString(), product]));
    const grouped = new Map();
    for (const item of items) {
      const product = productsById.get(item.product.toString());
      const quantity = Number(item.quantity);
      const offeredPrice = Number(item.offeredPrice ?? product?.price);
      if (!product) return res.status(404).json({ success: false, message: 'One or more products are no longer available' });
      if (!Number.isInteger(quantity) || quantity < product.minimumOrderQuantity || quantity > product.quantity) return res.status(400).json({ success: false, message: `${product.name} quantity must be between ${product.minimumOrderQuantity} and ${product.quantity}` });
      if (!Number.isFinite(offeredPrice) || offeredPrice <= 0) return res.status(400).json({ success: false, message: `Invalid offered price for ${product.name}` });
      const farmerId = product.farmer._id.toString();
      if (!grouped.has(farmerId)) grouped.set(farmerId, []);
      grouped.get(farmerId).push({ product: product._id, farmer: product.farmer._id, name: product.name, quantity, unit: product.priceUnit, offeredPrice, productValue: Number((quantity * offeredPrice).toFixed(2)) });
    }

    const requests = [];
    for (const [farmerId, farmerItems] of grouped) {
      const duplicate = await PurchaseRequest.findOne({ buyer: req.user._id, farmer: farmerId, status: { $in: ACTIVE_STATUSES }, 'items.product': { $in: farmerItems.map((item) => item.product) } });
      if (duplicate) return res.status(409).json({ success: false, message: 'An active request already exists for one of these products' });
      const request = await PurchaseRequest.create({ buyer: req.user._id, farmer: farmerId, items: farmerItems, deliveryAddress, preferredDeliveryDate: preferredDeliveryDate || undefined, qualityRequirements, additionalRequirements, idempotencyKey, history: [{ status: 'Submitted', actor: req.user._id, note: 'Purchase request submitted' }] });
      await request.populate([{ path: 'buyer', select: 'name phone avatar' }, { path: 'farmer', select: 'name farmName avatar' }, { path: 'items.product', select: 'images price priceUnit location' }]);
      requests.push(request);
      await createNotification({ recipient: farmerId, actor: req.user._id, type: 'order', title: 'New purchase request', body: `${req.user.name} sent a purchase request for ${farmerItems.map((item) => item.name).join(', ')}.`, link: `/purchase-requests/${request._id}` });
    }
    res.status(201).json({ success: true, requests });
  } catch (error) { next(error); }
};

exports.getMyPurchaseRequests = async (req, res, next) => {
  try {
    const query = req.user.role === 'farmer' ? { farmer: req.user._id } : { buyer: req.user._id };
    if (req.query.status) query.status = req.query.status;
    const page = Math.max(Number(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const [total, requests] = await Promise.all([PurchaseRequest.countDocuments(query), PurchaseRequest.find(query).populate('buyer', 'name avatar').populate('farmer', 'name farmName avatar').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit)]);
    res.json({ success: true, total, page, pages: Math.ceil(total / limit), requests });
  } catch (error) { next(error); }
};

exports.getPurchaseRequest = async (req, res, next) => {
  try {
    const request = await PurchaseRequest.findById(req.params.id).populate('buyer', 'name phone avatar').populate('farmer', 'name farmName avatar').populate('items.product', 'images price priceUnit location');
    if (!request) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    if (![request.buyer._id.toString(), request.farmer._id.toString()].includes(req.user._id.toString())) return res.status(403).json({ success: false, message: 'Not authorized to view this request' });
    res.json({ success: true, request });
  } catch (error) { next(error); }
};

exports.updatePurchaseRequestStatus = async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const allowed = { Submitted: ['Under Review', 'Rejected'], 'Under Review': ['Negotiating', 'Offer Accepted', 'Rejected'], Negotiating: ['Offer Accepted', 'Rejected'], 'Offer Accepted': [] };
    const request = await PurchaseRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Purchase request not found' });
    const isFarmer = request.farmer.toString() === req.user._id.toString();
    const isBuyer = request.buyer.toString() === req.user._id.toString();
    if (!isFarmer && !isBuyer) return res.status(403).json({ success: false, message: 'Not authorized to update this request' });
    if (!allowed[request.status]?.includes(status)) return res.status(400).json({ success: false, message: `Cannot move request from ${request.status} to ${status}` });
    if (status === 'Offer Accepted' && !isFarmer) return res.status(403).json({ success: false, message: 'Only the farmer can accept the initial request' });
    request.status = status;
    request.history.push({ status, actor: req.user._id, note: note || undefined });
    await request.save();
    await createNotification({ recipient: isFarmer ? request.buyer : request.farmer, actor: req.user._id, type: 'order', title: 'Purchase request updated', body: `Request #${request._id.toString().slice(-8).toUpperCase()} is now ${status}.`, link: `/purchase-requests/${request._id}` });
    res.json({ success: true, request });
  } catch (error) { next(error); }
};
