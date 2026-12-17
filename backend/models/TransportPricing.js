const mongoose = require('mongoose');

const transportPricingSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'default' },
  baseCharge: { type: Number, min: 0, default: 80 },
  perKm: { type: Number, min: 0, default: 8 },
  minimumCharge: { type: Number, min: 0, default: 120 },
  perKg: { type: Number, min: 0, default: 0.5 },
  handlingCharge: { type: Number, min: 0, default: 0 },
  vehicleTypeMultipliers: { type: Map, of: Number, default: { 'Mini Truck': 1, Pickup: 1, 'Cargo Truck': 1.35, 'Refrigerated Vehicle': 1.75 } },
}, { timestamps: true });

module.exports = mongoose.model('TransportPricing', transportPricingSchema);
