const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  type: { type: String, enum: ['Mini Truck', 'Pickup', 'Cargo Truck', 'Refrigerated Vehicle'], required: true },
  registrationNumber: { type: String, required: true, trim: true, uppercase: true, unique: true },
  loadCapacityKg: { type: Number, required: true, min: 1 },
  availability: { type: String, enum: ['Available', 'Assigned', 'Maintenance', 'Inactive'], default: 'Available' },
  notes: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

vehicleSchema.index({ availability: 1, type: 1 });
module.exports = mongoose.model('Vehicle', vehicleSchema);
