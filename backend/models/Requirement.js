const mongoose = require('mongoose');

const requirementSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cropName: {
      type: String,
      required: [true, 'Crop name is required'],
      trim: true,
      maxlength: 100,
    },
    category: {
      type: String,
      enum: ['Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Pulses', 'Others'],
      default: 'Others',
    },
    variety: { type: String, trim: true, maxlength: 100 },
    quantity: { type: Number, required: true, min: 1 },
    unit: {
      type: String,
      enum: ['kg', 'quintal', 'ton', 'piece', 'dozen', 'box', 'liter'],
      required: true,
    },
    expectedPrice: { type: Number, required: true, min: 0.01 },
    qualityRequirements: { type: String, trim: true, maxlength: 1000 },
    location: {
      state: { type: String, required: true, trim: true, maxlength: 100 },
      district: { type: String, required: true, trim: true, maxlength: 100 },
      mandal: { type: String, trim: true, maxlength: 100 },
      village: { type: String, trim: true, maxlength: 100 },
    },
    deliveryDate: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    fulfilledQuantity: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['open', 'fulfilled', 'closed', 'expired'],
      default: 'open',
      index: true,
    },
  },
  { timestamps: true }
);

requirementSchema.index({ status: 1, expiresAt: 1, createdAt: -1 });
requirementSchema.index({ 'location.state': 1, 'location.district': 1, status: 1 });

module.exports = mongoose.model('Requirement', requirementSchema);
