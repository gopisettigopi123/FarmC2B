const Order = require('../models/Order');
const Product = require('../models/Product');

// @desc    Place new order
// @route   POST /api/orders
// @access  Private (Buyer)
exports.placeOrder = async (req, res, next) => {
  try {
    const { items, deliveryAddress, paymentMethod, notes } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ success: false, message: 'No items in order' });
    }

    // Validate and enrich items
    let totalAmount = 0;
    let farmerId;
    let containsPreOrder = false;
    let depositAmount = 0;
    const enrichedItems = [];

    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ success: false, message: `Product ${item.product} not found` });
      }
      if (!product.isAvailable || product.quantity < item.quantity) {
        return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}` });
      }

      farmerId = product.farmer;
      const linePrice = product.price * item.quantity;
      totalAmount += linePrice;

      enrichedItems.push({
        product: product._id,
        name: product.name,
        image: product.images[0] || '',
        price: product.price,
        quantity: item.quantity,
        priceUnit: product.priceUnit,
        farmer: product.farmer,
      });

      // Check for pre-order
      if (product.isPreOrder) {
        containsPreOrder = true;
        const deposit = (linePrice * (product.depositPercentage || 20)) / 100;
        depositAmount += deposit;
      }

      // Deduct stock (even for pre-orders, we reserve the 'future' stock)
      await Product.findByIdAndUpdate(product._id, {
        $inc: { quantity: -item.quantity, soldCount: item.quantity },
      });
    }

    const phases = [];
    if (containsPreOrder) {
      phases.push({
        phase: 'Deposit',
        amount: depositAmount,
        isPaid: paymentMethod === 'Online',
        paidAt: paymentMethod === 'Online' ? new Date() : null,
      });
      phases.push({
        phase: 'Final',
        amount: totalAmount - depositAmount,
        isPaid: false,
      });
    }

    const order = await Order.create({
      buyer: req.user._id,
      farmer: farmerId,
      items: enrichedItems,
      totalAmount,
      deliveryAddress,
      paymentMethod: paymentMethod || 'COD',
      isPreOrder: containsPreOrder,
      escrowStatus: containsPreOrder ? 'Locked' : 'None',
      paymentPhases: phases,
      notes,
    });

    await order.populate([
      { path: 'buyer', select: 'name email phone' },
      { path: 'farmer', select: 'name farmName phone' },
    ]);

    res.status(201).json({ success: true, order });
  } catch (error) {
    next(error);
  }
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

    // Farmers can accept/reject/ship/deliver; buyers can cancel pending orders
    if (!isFarmerOwner && !isBuyer) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const validTransitions = {
      farmer: ['Accepted', 'Rejected', 'Shipped', 'Delivered', 'Harvested'],
      buyer: ['Cancelled'],
    };

    const role = isFarmerOwner ? 'farmer' : 'buyer';
    if (!validTransitions[role].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status transition' });
    }

    order.status = status;
    if (cancelReason) order.cancelReason = cancelReason;
    if (trackingInfo) order.trackingInfo = trackingInfo;
    if (status === 'Delivered') {
      order.isDelivered = true;
      order.deliveredAt = new Date();
    }

    await order.save();
    res.json({ success: true, order });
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
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    if (order.buyer.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    if (order.status !== 'Delivered') {
      return res.status(400).json({ success: false, message: 'Can only release escrow after delivery confirmation' });
    }

    order.escrowStatus = 'Released';
    await order.save();

    res.json({ success: true, message: 'Funds released from escrow', order });
  } catch (error) {
    next(error);
  }
};
