const Order = require('../models/Order');
const Product = require('../models/Product');
const Requirement = require('../models/Requirement');
const mongoose = require('mongoose');
const { createNotification } = require('../services/notificationService');
const { notifyAdminsOfAcceptedOrder } = require('./transportController');

// @desc    Place new order
// @route   POST /api/orders
// @access  Private (Buyer)
exports.placeOrder = async (req, res, next) => {
  return res.status(410).json({ success: false, message: 'Instant checkout is disabled. Submit a purchase request instead.' });
  /*
  const adjustedInventory = [];
  const createdOrders = [];

  try {
    const { items, deliveryAddress, paymentMethod, notes } = req.body;
    const checkoutKey = req.get('Idempotency-Key');

    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return res.status(400).json({ success: false, message: 'No items in order' });
    }
    if (checkoutKey && (typeof checkoutKey !== 'string' || checkoutKey.length < 16 || checkoutKey.length > 100)) {
      return res.status(400).json({ success: false, message: 'Invalid checkout request key' });
    }
    if (paymentMethod && paymentMethod !== 'COD') {
      return res.status(400).json({ success: false, message: 'Online payments are not available' });
    }

    if (checkoutKey) {
      const previousOrders = await Order.find({ buyer: req.user._id, checkoutKey })
        .populate('buyer', 'name email phone')
        .populate('farmer', 'name farmName phone');
      if (previousOrders.length) {
        return res.status(200).json({ success: true, orders: previousOrders, replayed: true });
      }
    }

    for (const item of items) {
      if (!item || !mongoose.isValidObjectId(item.product)) {
        return res.status(400).json({ success: false, message: 'Each order item must have a valid product' });
      }
      if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
        return res.status(400).json({ success: false, message: 'Order quantities must be positive whole numbers' });
      }
    }

    const requestedQuantities = new Map();
    for (const item of items) {
      const productId = item.product.toString();
      requestedQuantities.set(productId, (requestedQuantities.get(productId) || 0) + item.quantity);
    }

    const products = await Product.find({ _id: { $in: [...requestedQuantities.keys()] } });
    const productsById = new Map(products.map((product) => [product._id.toString(), product]));
    const ordersByFarmer = new Map();

    for (const [productId, quantity] of requestedQuantities) {
      const product = productsById.get(productId);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product ${productId} not found` });
      }
      if (!Number.isFinite(product.price) || product.price <= 0) {
        return res.status(400).json({ success: false, message: `Invalid price for ${product.name}` });
      }
      if (!product.isAvailable || product.quantity < quantity) {
        return res.status(409).json({ success: false, message: `Insufficient stock for ${product.name}` });
      }
      if (!Number.isFinite(product.minimumOrderQuantity) || quantity < product.minimumOrderQuantity) {
        return res.status(400).json({
          success: false,
          message: `Minimum order for ${product.name} is ${product.minimumOrderQuantity}`,
        });
      }

      const farmerId = product.farmer.toString();
      if (!ordersByFarmer.has(farmerId)) {
        ordersByFarmer.set(farmerId, { farmer: product.farmer, items: [], totalAmount: 0, isPreOrder: false });
      }
      const orderGroup = ordersByFarmer.get(farmerId);
      const lineTotal = product.price * quantity;
      if (!Number.isFinite(lineTotal) || !Number.isFinite(orderGroup.totalAmount + lineTotal)) {
        return res.status(400).json({ success: false, message: 'Order total is invalid' });
      }
      orderGroup.totalAmount += lineTotal;
      orderGroup.isPreOrder = orderGroup.isPreOrder || product.isPreOrder;
      orderGroup.items.push({
        product: product._id,
        name: product.name,
        image: product.images[0] || '',
        price: product.price,
        quantity,
        priceUnit: product.priceUnit,
        farmer: product.farmer,
      });
    }

    for (const [productId, quantity] of requestedQuantities) {
      const product = productsById.get(productId);
      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          farmer: product.farmer,
          price: product.price,
          minimumOrderQuantity: product.minimumOrderQuantity,
          isAvailable: true,
          quantity: { $gte: quantity },
        },
        { $inc: { quantity: -quantity, soldCount: quantity } },
        { new: true }
      );
      if (!updatedProduct) {
        const error = new Error(`Stock or price changed for ${product.name}; please review your cart`);
        error.statusCode = 409;
        throw error;
      }
      adjustedInventory.push({ productId: product._id, quantity });
    }

    const orders = [];
    const sortedGroups = [...ordersByFarmer.entries()].sort(([farmerA], [farmerB]) => farmerA.localeCompare(farmerB));
    for (const [, group] of sortedGroups) {
      const order = await Order.create({
        buyer: req.user._id,
        farmer: group.farmer,
        ...(checkoutKey ? { checkoutKey } : {}),
        items: group.items,
        totalAmount: group.totalAmount,
        finalAmount: group.totalAmount,
        deliveryAddress,
        paymentMethod: 'COD',
        isPreOrder: group.isPreOrder,
        notes,
      });
      createdOrders.push(order._id);
      orders.push(order);
    }

    await Promise.all(orders.map((order) => order.populate([
      { path: 'buyer', select: 'name email phone' },
      { path: 'farmer', select: 'name farmName phone' },
    ])));
    await Promise.all(orders.map((order) => createNotification({
      recipient: order.farmer._id || order.farmer,
      actor: req.user._id,
      type: 'order',
      title: 'New order received',
      body: `Order #${order._id.toString().slice(-8).toUpperCase()} is waiting for your response.`,
      link: `/orders/${order._id}`,
    })));

    res.status(201).json({ success: true, orders, ...(orders.length === 1 ? { order: orders[0] } : {}) });
  } catch (error) {
    const cleanupErrors = [];
    let ordersRemoved = true;
    if (createdOrders.length) {
      try {
        await Order.deleteMany({ _id: { $in: createdOrders } });
      } catch (cleanupError) {
        ordersRemoved = false;
        cleanupErrors.push(cleanupError);
      }
    }
    if (ordersRemoved && adjustedInventory.length) {
      await Promise.all(adjustedInventory.map(async ({ productId, quantity }) => {
        try {
          const result = await Product.updateOne(
            { _id: productId },
            { $inc: { quantity, soldCount: -quantity } }
          );
          if (result.matchedCount !== 1) {
            cleanupErrors.push(new Error(`Product ${productId} was not found while restoring inventory`));
          }
        } catch (cleanupError) {
          cleanupErrors.push(cleanupError);
        }
      }));
    }
    if (cleanupErrors.length) {
      return next(new Error(`Checkout failed and inventory/order cleanup was incomplete: ${cleanupErrors[0].message}`));
    }
    if (error.code === 11000 && req.get('Idempotency-Key')) {
      const previousOrders = await Order.find({
        buyer: req.user._id,
        checkoutKey: req.get('Idempotency-Key'),
      })
        .populate('buyer', 'name email phone')
        .populate('farmer', 'name farmName phone');
      if (previousOrders.length) {
        return res.status(200).json({ success: true, orders: previousOrders, replayed: true });
      }
    }
    next(error);
  }
  */
};

// @desc    Get my orders (buyer or farmer)
// @route   GET /api/orders
// @access  Private
exports.getMyOrders = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const query = {};

    if (req.user.role === 'buyer') {
      query.buyer = req.user._id;
    } else if (req.user.role === 'farmer') {
      query.farmer = req.user._id;
    }

    if (status) query.status = status;

    const skip = (Number(page) - 1) * Number(limit);
    const total = await Order.countDocuments(query);
    const orders = await Order.find(query)
      .populate('buyer', 'name email phone avatar')
      .populate('farmer', 'name farmName phone avatar')
      .populate('items.product', 'name images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.json({ success: true, total, page: Number(page), pages: Math.ceil(total / limit), orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('buyer', 'name email phone avatar address')
      .populate('farmer', 'name farmName phone farmLocation avatar')
      .populate('items.product', 'name images category');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isOwner =
      order.buyer._id.toString() === req.user._id.toString() ||
      order.farmer._id.toString() === req.user._id.toString() ||
      req.user.role === 'admin';

    if (!isOwner) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private (Farmer)
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status, cancelReason, trackingInfo } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isFarmerOwner = order.farmer.toString() === req.user._id.toString();
    const isBuyer = order.buyer.toString() === req.user._id.toString();

    if (!isFarmerOwner && !isBuyer) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const validNextStatuses = isFarmerOwner
      ? {
          Pending: ['Accepted', 'Rejected'],
          Accepted: order.isPreOrder ? ['Harvested'] : [],
          Harvested: [],
          Shipped: [],
        }[order.status] || []
      : order.status === 'Pending' ? ['Cancelled'] : [];

    if (!validNextStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status transition' });
    }

    const updates = { status };
    if (cancelReason) updates.cancelReason = cancelReason;
    if (trackingInfo) updates.trackingInfo = trackingInfo;
    if (status === 'Delivered') {
      updates.isDelivered = true;
      updates.deliveredAt = new Date();
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!updatedOrder) {
      return res.status(409).json({ success: false, message: 'Order status changed; refresh and try again' });
    }

    if (status === 'Rejected' || status === 'Cancelled') {
      if (order.inventoryStatus !== 'Released') {
        for (const item of order.items) {
          if (!item.product) continue;
          const result = await Product.updateOne(
            { _id: item.product },
            { $inc: { quantity: item.quantity, soldCount: -item.quantity } }
          );
          if (result.matchedCount !== 1) {
            throw new Error(`Product ${item.product} was not found while restoring inventory`);
          }
        }
        const released = await Order.updateOne(
          { _id: order._id, inventoryStatus: { $ne: 'Released' } },
          { $set: { inventoryStatus: 'Released', inventoryReleasedAt: new Date() } }
        );
        if (released.matchedCount !== 1) throw new Error(`Order ${order._id} inventory was already released`);
      }

      if (order.requirement) {
        const quantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
        const requirement = await Requirement.findByIdAndUpdate(
          order.requirement,
          { $inc: { fulfilledQuantity: -quantity } },
          { new: true }
        );
        if (!requirement) {
          throw new Error(`Requirement ${order.requirement} was not found while restoring its quantity`);
        }
        if (requirement.status === 'fulfilled' && requirement.fulfilledQuantity < requirement.quantity) {
          await Requirement.updateOne(
            { _id: requirement._id, status: 'fulfilled', fulfilledQuantity: requirement.fulfilledQuantity },
            { $set: { status: 'open' } }
          );
        }
      }
    }

    await createNotification({
      recipient: isFarmerOwner ? order.buyer : order.farmer,
      actor: req.user._id,
      type: 'order',
      title: 'Order status updated',
      body: `Order #${order._id.toString().slice(-8).toUpperCase()} is now ${status}.`,
      link: `/orders/${order._id}`,
    });
    if (status === 'Accepted') await notifyAdminsOfAcceptedOrder(updatedOrder, req.user._id);

    res.json({ success: true, order: updatedOrder });
  } catch (error) {
    next(error);
  }
};

// @desc    Get farmer earnings stats
// @route   GET /api/orders/stats/farmer
// @access  Private (Farmer)
exports.getFarmerStats = async (req, res, next) => {
  try {
    const orders = await Order.find({ farmer: req.user._id });
    const totalRevenue = orders
      .filter((o) => o.status === 'Delivered')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;

    res.json({ success: true, stats: { totalRevenue, totalOrders, pendingOrders, completedOrders } });
  } catch (error) {
    next(error);
  }
};
// @desc    Release escrow funds to farmer
// @route   POST /api/orders/:id/release-escrow
// @access  Private (Buyer or Admin)
exports.releaseEscrow = async (req, res, next) => {
  res.status(410).json({
    success: false,
    message: 'Escrow and online payments are disabled until a verified payment provider is integrated',
  });
};
