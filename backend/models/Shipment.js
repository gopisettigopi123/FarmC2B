const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema({
  address: { type: String, required: true, trim: true, maxlength: 500 },
  lat: { type: Number, min: -90, max: 90 },
  lng: { type: Number, min: -180, max: 180 },
  scheduledAt: Date,
}, { _id: false });

const shipmentSchema = new mongoose.Schema({
  orders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true }],
  pickupLocations: [{ farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, ...pointSchema.obj }],
  deliveryLocations: [{ buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, ...pointSchema.obj }],
  vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
  driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
  status: { type: String, enum: ['Awaiting Assignment', 'Vehicle Assigned', 'Pickup Scheduled', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered', 'Failed Delivery', 'Cancelled'], default: 'Awaiting Assignment' },
  statusHistory: [{ status: String, note: String, actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now } }],
  distanceKm: { type: Number, min: 0, default: 0 },
  durationMinutes: { type: Number, min: 0, default: 0 },
  loadWeightKg: { type: Number, min: 0, default: 0 },
  charge: { type: Number, min: 0, default: 0 },
  chargeBreakdown: { type: mongoose.Schema.Types.Mixed, default: {} },
  chargeApprovalStatus: { type: String, enum: ['NotRequired', 'Pending', 'Confirmed', 'Declined'], default: 'NotRequired' },
  trackingId: { type: String, unique: true, sparse: true, index: true },
  lastLocation: { lat: Number, lng: Number, updatedAt: Date },
  deliveredAt: Date,
  buyerConfirmedAt: Date,
  failureReason: { type: String, maxlength: 500 },
}, { timestamps: true });

shipmentSchema.index({ status: 1, createdAt: -1 });
shipmentSchema.index({ orders: 1 });
module.exports = mongoose.model('Shipment', shipmentSchema);
