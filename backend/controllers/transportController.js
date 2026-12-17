const crypto = require('crypto');
const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Shipment = require('../models/Shipment');
const TransportPricing = require('../models/TransportPricing');
const Order = require('../models/Order');
const User = require('../models/User');
const { createNotification } = require('../services/notificationService');
const { getRouteEstimate } = require('../services/mapsService');

const statuses = ['Awaiting Assignment', 'Vehicle Assigned', 'Pickup Scheduled', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed Delivery', 'Cancelled'];
const transitions = {
  'Awaiting Assignment': ['Vehicle Assigned', 'Cancelled'],
  'Vehicle Assigned': ['Pickup Scheduled', 'Cancelled'],
  'Pickup Scheduled': ['Picked Up', 'Cancelled'],
  'Picked Up': ['In Transit', 'Failed Delivery'],
  'In Transit': ['Out for Delivery', 'Failed Delivery'],
  'Out for Delivery': ['Delivered', 'Failed Delivery'],
  'Delivered': [], 'Failed Delivery': ['Pickup Scheduled', 'Cancelled'], 'Cancelled': [],
};

const validNumber = (value, fallback = 0) => Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : fallback;
const makeTrackingId = () => `FC2B-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

async function getPricing() {
  return TransportPricing.findOneAndUpdate({ key: 'default' }, { $setOnInsert: { key: 'default' } }, { new: true, upsert: true, setDefaultsOnInsert: true });
}

async function calculateCharge({ distanceKm, loadWeightKg, vehicleType, manualCharge }) {
  const pricing = await getPricing();
  const multiplier = Number(pricing.vehicleTypeMultipliers?.get?.(vehicleType) || pricing.vehicleTypeMultipliers?.[vehicleType] || 1);
  const calculated = Math.max(pricing.minimumCharge, (pricing.baseCharge + distanceKm * pricing.perKm + loadWeightKg * pricing.perKg + pricing.handlingCharge) * multiplier);
  return { charge: manualCharge !== undefined ? validNumber(manualCharge) : Math.round(calculated * 100) / 100, calculatedCharge: Math.round(calculated * 100) / 100, pricing };
}

async function notifyShipment(shipment, title, body, actor) {
  const orders = await Order.find({ _id: { $in: shipment.orders } }).select('buyer farmer');
  const recipients = [...new Set(orders.flatMap((order) => [order.buyer.toString(), order.farmer.toString()]))];
  await Promise.all(recipients.map((recipient) => createNotification({ recipient, actor, type: 'system', title, body, link: `/orders/${shipment.orders[0]}`, metadata: { shipmentId: shipment._id, trackingId: shipment.trackingId } })));
}

exports.listVehicles = async (req, res, next) => { try { res.json({ success: true, vehicles: await Vehicle.find().sort({ availability: 1, type: 1 }) }); } catch (e) { next(e); } };
exports.createVehicle = async (req, res, next) => { try { const { type, registrationNumber, loadCapacityKg, availability, notes } = req.body; const vehicle = await Vehicle.create({ type, registrationNumber, loadCapacityKg, availability, notes }); res.status(201).json({ success: true, vehicle }); } catch (e) { next(e); } };
exports.updateVehicle = async (req, res, next) => { try { const allowed = ['type', 'registrationNumber', 'loadCapacityKg', 'availability', 'notes']; const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]])); const vehicle = await Vehicle.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }); if (!vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' }); res.json({ success: true, vehicle }); } catch (e) { next(e); } };

exports.listDrivers = async (req, res, next) => { try { res.json({ success: true, drivers: await Driver.find().sort({ availability: 1, name: 1 }) }); } catch (e) { next(e); } };
exports.createDriver = async (req, res, next) => {
  try {
    const { name, phone, email, password, licenseNumber, availability, notes } = req.body;
    let user;
    if (email && password) {
      if (password.length < 6) return res.status(400).json({ success: false, message: 'Driver password must be at least 6 characters' });
      user = await User.create({ name, email, password, phone, role: 'driver', isVerified: true, verificationStatus: 'approved' });
    }
    const driver = await Driver.create({ user: user?._id, name, phone, email, licenseNumber, availability, notes });
    res.status(201).json({ success: true, driver, loginCreated: Boolean(user) });
  } catch (e) { next(e); }
};
exports.updateDriver = async (req, res, next) => { try { const allowed = ['name', 'phone', 'email', 'licenseNumber', 'availability', 'notes']; const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]])); const driver = await Driver.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true }); if (!driver) return res.status(404).json({ success: false, message: 'Driver not found' }); res.json({ success: true, driver }); } catch (e) { next(e); } };

exports.getPricing = async (req, res, next) => { try { res.json({ success: true, pricing: await getPricing() }); } catch (e) { next(e); } };
exports.updatePricing = async (req, res, next) => { try { const allowed = ['baseCharge', 'perKm', 'minimumCharge', 'perKg', 'handlingCharge', 'vehicleTypeMultipliers']; const updates = Object.fromEntries(allowed.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]])); const pricing = await TransportPricing.findOneAndUpdate({ key: 'default' }, updates, { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }); res.json({ success: true, pricing }); } catch (e) { next(e); } };
exports.estimateCharge = async (req, res, next) => { try { const distanceKm = validNumber(req.body.distanceKm); const loadWeightKg = validNumber(req.body.loadWeightKg); const result = await calculateCharge({ distanceKm, loadWeightKg, vehicleType: req.body.vehicleType || 'Mini Truck' }); res.json({ success: true, charge: result.charge, calculatedCharge: result.calculatedCharge, distanceKm, loadWeightKg }); } catch (e) { next(e); } };

exports.listShipments = async (req, res, next) => {
  try {
    const query = req.query.status ? { status: req.query.status } : {};
    const shipments = await Shipment.find(query).populate('orders', 'buyer farmer totalAmount status deliveryAddress items').populate('vehicle driver').sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, shipments });
  } catch (e) { next(e); }
};

exports.listMyShipments = async (req, res, next) => {
  try {
    let query = {};
    if (req.user.role === 'driver') {
      const driver = await Driver.findOne({ user: req.user._id });
      query = { driver: driver?._id || null };
    } else if (req.user.role === 'buyer') {
      query = { orders: { $in: await Order.find({ buyer: req.user._id }).distinct('_id') } };
    } else if (req.user.role === 'farmer') {
      query = { orders: { $in: await Order.find({ farmer: req.user._id }).distinct('_id') } };
    }
    const shipments = await Shipment.find(query).populate('orders', 'buyer farmer totalAmount status deliveryAddress').populate('vehicle driver').sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, shipments });
  } catch (e) { next(e); }
};

exports.listPending = async (req, res, next) => {
  try {
    const used = await Shipment.find({ status: { $nin: ['Cancelled', 'Failed Delivery'] } }).distinct('orders');
    const orders = await Order.find({ status: { $in: ['Accepted', 'Harvested'] }, _id: { $nin: used } }).populate('buyer farmer', 'name farmName phone farmLocation address').sort({ updatedAt: -1 }).limit(100);
    res.json({ success: true, orders });
  } catch (e) { next(e); }
};

exports.createShipment = async (req, res, next) => {
  try {
    const { orderIds, pickupLocations, deliveryLocations, distanceKm, durationMinutes, loadWeightKg, scheduledAt, vehicleId, driverId, manualCharge } = req.body;
    if (!Array.isArray(orderIds) || !orderIds.length || orderIds.some((id) => !mongoose.isValidObjectId(id))) return res.status(400).json({ success: false, message: 'At least one valid accepted order is required' });
    const orders = await Order.find({ _id: { $in: orderIds }, status: { $in: ['Accepted', 'Harvested'] } });
    if (orders.length !== orderIds.length) return res.status(409).json({ success: false, message: 'Only accepted orders can be dispatched' });
    const existing = await Shipment.findOne({ orders: { $in: orderIds }, status: { $nin: ['Cancelled', 'Failed Delivery'] } });
    if (existing) return res.status(409).json({ success: false, message: 'One of these orders is already in an active shipment' });
    const vehicle = vehicleId ? await Vehicle.findById(vehicleId) : null;
    if (vehicleId && !vehicle) return res.status(404).json({ success: false, message: 'Vehicle not found' });
    const driver = driverId ? await Driver.findById(driverId) : null;
    if (driverId && !driver) return res.status(404).json({ success: false, message: 'Driver not found' });
    const weight = validNumber(loadWeightKg);
    if (vehicle && vehicle.availability !== 'Available') return res.status(409).json({ success: false, message: 'Vehicle is not available for this assignment' });
    if (driver && driver.availability !== 'Available') return res.status(409).json({ success: false, message: 'Driver is not available for this assignment' });
    if (vehicle && weight > vehicle.loadCapacityKg) return res.status(409).json({ success: false, message: 'Vehicle would be overloaded' });
    const mapRoute = !Number(distanceKm) && pickupLocations?.[0] && deliveryLocations?.[0] ? await getRouteEstimate(pickupLocations[0], deliveryLocations[0]).catch(() => null) : null;
    const distance = validNumber(distanceKm, mapRoute?.distanceKm || 0); const duration = validNumber(durationMinutes, mapRoute?.durationMinutes || 0);
    const chargeResult = await calculateCharge({ distanceKm: distance, loadWeightKg: weight, vehicleType: vehicle?.type || 'Mini Truck', manualCharge });
    const chargeApprovalStatus = manualCharge !== undefined && chargeResult.charge !== chargeResult.calculatedCharge ? 'Pending' : 'NotRequired';
    const shipmentStatus = vehicle && driver && chargeApprovalStatus === 'NotRequired' ? 'Vehicle Assigned' : 'Awaiting Assignment';
    const shipment = await Shipment.create({ orders: orderIds, pickupLocations: pickupLocations || orders.map((order) => ({ farmer: order.farmer, address: order.farmer?.farmLocation || 'Pickup location pending' })), deliveryLocations: deliveryLocations || orders.map((order) => ({ buyer: order.buyer, address: [order.deliveryAddress?.street, order.deliveryAddress?.city, order.deliveryAddress?.state, order.deliveryAddress?.pincode].filter(Boolean).join(', ') })), distanceKm: distance, durationMinutes: duration, loadWeightKg: weight, charge: chargeResult.charge, chargeApprovalStatus, chargeBreakdown: { calculatedCharge: chargeResult.calculatedCharge, manualAdjustment: manualCharge !== undefined, distanceKm: distance, loadWeightKg: weight }, vehicle: vehicle?._id, driver: driver?._id, trackingId: makeTrackingId(), status: shipmentStatus, statusHistory: [{ status: shipmentStatus, actor: req.user._id, note: 'Shipment created by administrator' }], ...(scheduledAt ? { 'pickupLocations.0.scheduledAt': scheduledAt } : {}) });
    const totalProductAmount = orders.reduce((sum, order) => sum + order.totalAmount, 0) || 1;
    await Promise.all(orders.map((order) => { const share = Math.round(chargeResult.charge * (order.totalAmount / totalProductAmount) * 100) / 100; return Order.updateOne({ _id: order._id }, { $set: { transportationCharge: share, finalAmount: order.totalAmount + share } }); }));
    if (vehicle && chargeApprovalStatus === 'NotRequired') await Vehicle.findByIdAndUpdate(vehicle._id, { availability: 'Assigned' });
    if (driver && chargeApprovalStatus === 'NotRequired') await Driver.findByIdAndUpdate(driver._id, { availability: 'Assigned' });
    await notifyShipment(shipment, 'Transportation arranged', `Shipment ${shipment.trackingId} has been created for your order.`, req.user._id);
    res.status(201).json({ success: true, shipment });
  } catch (e) { next(e); }
};

exports.assignShipment = async (req, res, next) => {
  try {
    const { vehicleId, driverId, scheduledAt } = req.body; const shipment = await Shipment.findById(req.params.id);
    if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });
    const vehicle = await Vehicle.findById(vehicleId); const driver = await Driver.findById(driverId);
    if (!vehicle || !driver) return res.status(404).json({ success: false, message: 'Vehicle and driver are required' });
    if (shipment.chargeApprovalStatus === 'Pending') return res.status(409).json({ success: false, message: 'Buyer confirmation is required for the adjusted transportation charge' });
    if (vehicle.availability === 'Maintenance' || vehicle.availability === 'Inactive' || driver.availability === 'Inactive') return res.status(409).json({ success: false, message: 'Vehicle or driver is unavailable' });
    if (shipment.loadWeightKg > vehicle.loadCapacityKg) return res.status(409).json({ success: false, message: `Load exceeds vehicle capacity of ${vehicle.loadCapacityKg} kg` });
    const conflict = await Shipment.findOne({ _id: { $ne: shipment._id }, vehicle: vehicle._id, status: { $in: ['Vehicle Assigned', 'Pickup Scheduled', 'Picked Up', 'In Transit', 'Out for Delivery'] }, 'pickupLocations.scheduledAt': scheduledAt || shipment.pickupLocations?.[0]?.scheduledAt });
    if (conflict) return res.status(409).json({ success: false, message: 'Vehicle already has a conflicting assignment at this time' });
    shipment.vehicle = vehicle._id; shipment.driver = driver._id; shipment.status = shipment.status === 'Awaiting Assignment' ? 'Vehicle Assigned' : shipment.status; if (scheduledAt) shipment.pickupLocations[0].scheduledAt = scheduledAt; shipment.statusHistory.push({ status: shipment.status, actor: req.user._id, note: 'Vehicle and driver assigned' }); await shipment.save();
    await Vehicle.updateMany({ _id: { $in: [vehicle._id, shipment.vehicle].filter(Boolean) } }, { availability: 'Assigned' }); await Driver.findByIdAndUpdate(driver._id, { availability: 'Assigned' });
    await notifyShipment(shipment, 'Vehicle assigned', `Shipment ${shipment.trackingId} has a vehicle and driver assigned.`, req.user._id);
    res.json({ success: true, shipment: await shipment.populate('vehicle driver') });
  } catch (e) { next(e); }
};

exports.updateShipmentStatus = async (req, res, next) => {
  try {
    const shipment = await Shipment.findById(req.params.id).populate('vehicle driver'); if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' });
    const nextStatus = req.body.status; if (!statuses.includes(nextStatus) || !transitions[shipment.status].includes(nextStatus)) return res.status(400).json({ success: false, message: `Cannot move shipment from ${shipment.status} to ${nextStatus}` });
    const isAdmin = req.user.role === 'admin'; const isAssignedDriver = req.user.role === 'driver' && shipment.driver?.user?.toString() === req.user._id.toString(); if (!isAdmin && !isAssignedDriver) return res.status(403).json({ success: false, message: 'Only an administrator or assigned driver may update shipment status' });
    shipment.status = nextStatus; shipment.statusHistory.push({ status: nextStatus, actor: req.user._id, note: req.body.note?.slice(0, 300) }); if (nextStatus === 'Delivered') shipment.deliveredAt = new Date(); if (nextStatus === 'Failed Delivery') shipment.failureReason = req.body.note?.slice(0, 500); await shipment.save();
    if (nextStatus === 'Picked Up') await Order.updateMany({ _id: { $in: shipment.orders } }, { $set: { status: 'Shipped' } });
    if (nextStatus === 'Delivered') await Order.updateMany({ _id: { $in: shipment.orders } }, { $set: { status: 'Delivered', isDelivered: true, deliveredAt: new Date() } });
    if (['Delivered', 'Cancelled', 'Failed Delivery'].includes(nextStatus)) { if (shipment.vehicle) await Vehicle.findByIdAndUpdate(shipment.vehicle._id, { availability: 'Available' }); if (shipment.driver) await Driver.findByIdAndUpdate(shipment.driver._id, { availability: 'Available' }); }
    await notifyShipment(shipment, `Shipment ${nextStatus}`, `Shipment ${shipment.trackingId} is now ${nextStatus}.`, req.user._id);
    res.json({ success: true, shipment });
  } catch (e) { next(e); }
};

exports.updateLocation = async (req, res, next) => {
  try {
    const { lat, lng } = req.body; if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng)) || Math.abs(Number(lat)) > 90 || Math.abs(Number(lng)) > 180) return res.status(400).json({ success: false, message: 'Valid coordinates are required' });
    const shipment = await Shipment.findById(req.params.id).populate('driver'); if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' }); if (shipment.driver && req.user.role !== 'admin' && shipment.driver.user?.toString() !== req.user._id.toString()) return res.status(403).json({ success: false, message: 'Only the assigned driver may update location' });
    shipment.lastLocation = { lat: Number(lat), lng: Number(lng), updatedAt: new Date() }; await shipment.save(); const io = req.app.get('io'); if (io) io.to(`shipment:${shipment._id}`).emit('shipmentLocation', { shipmentId: shipment._id, ...shipment.lastLocation }); res.json({ success: true, lastLocation: shipment.lastLocation });
  } catch (e) { next(e); }
};

exports.getShipment = async (req, res, next) => {
  try { const shipment = await Shipment.findById(req.params.id).populate('orders', 'buyer farmer totalAmount status deliveryAddress items').populate('vehicle driver'); if (!shipment) return res.status(404).json({ success: false, message: 'Shipment not found' }); const allowed = req.user.role === 'admin' || shipment.orders.some((order) => [order.buyer?._id, order.farmer?._id].some((id) => id?.toString() === req.user._id.toString())); if (!allowed) return res.status(403).json({ success: false, message: 'Not authorized' }); res.json({ success: true, shipment }); } catch (e) { next(e); }
};

exports.confirmDelivery = async (req, res, next) => { try { const shipment = await Shipment.findById(req.params.id).populate('orders', 'buyer'); if (!shipment || !shipment.orders.some((order) => order.buyer.toString() === req.user._id.toString())) return res.status(404).json({ success: false, message: 'Shipment not found' }); if (shipment.status !== 'Delivered') return res.status(400).json({ success: false, message: 'Shipment is not delivered yet' }); shipment.buyerConfirmedAt = new Date(); await shipment.save(); res.json({ success: true, shipment }); } catch (e) { next(e); } };
exports.confirmCharge = async (req, res, next) => { try { const shipment = await Shipment.findById(req.params.id).populate('orders', 'buyer'); if (!shipment || !shipment.orders.some((order) => order.buyer.toString() === req.user._id.toString())) return res.status(404).json({ success: false, message: 'Shipment not found' }); if (shipment.chargeApprovalStatus !== 'Pending') return res.status(400).json({ success: false, message: 'No charge confirmation is pending' }); shipment.chargeApprovalStatus = req.body.confirmed === false ? 'Declined' : 'Confirmed'; await shipment.save(); res.json({ success: true, shipment }); } catch (e) { next(e); } };

exports.getDashboard = async (req, res, next) => { try { const [status, vehicles, drivers] = await Promise.all([Shipment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]), Vehicle.aggregate([{ $group: { _id: '$availability', count: { $sum: 1 } } }]), Driver.aggregate([{ $group: { _id: '$availability', count: { $sum: 1 } } }])]); res.json({ success: true, status, vehicles, drivers }); } catch (e) { next(e); } };

exports.notifyAdminsOfAcceptedOrder = async (order, actor) => { const admins = await User.find({ role: 'admin', isActive: true }).select('_id'); await Promise.all(admins.map((admin) => createNotification({ recipient: admin._id, actor, type: 'system', title: 'Transportation request pending', body: `Accepted order #${order._id.toString().slice(-8).toUpperCase()} needs transportation assignment.`, link: '/admin' }))); };
