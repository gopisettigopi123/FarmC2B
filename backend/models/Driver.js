const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  email: { type: String, trim: true, lowercase: true, maxlength: 160 },
  licenseNumber: { type: String, trim: true, uppercase: true, maxlength: 60 },
  availability: { type: String, enum: ['Available', 'Assigned', 'Inactive'], default: 'Available' },
  notes: { type: String, trim: true, maxlength: 500 },
}, { timestamps: true });

driverSchema.index({ availability: 1 });
module.exports = mongoose.model('Driver', driverSchema);
