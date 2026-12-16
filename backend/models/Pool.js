const mongoose = require('mongoose');

const poolContributionSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved', // For simplicity, auto-approve contributions for now
    },
  },
  { timestamps: true }
);

const poolSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Pool title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['Vegetables', 'Fruits', 'Grains', 'Spices', 'Dairy', 'Pulses', 'Others'],
    },
    unit: {
      type: String,
      default: 'kg',
      enum: ['kg', 'quintal', 'ton', 'box'],
    },
    targetQuantity: {
      type: Number,
      required: [true, 'Target quantity is required'],
      min: [1, 'Target quantity must be greater than 0'],
    },
    collectedQuantity: {
      type: Number,
      default: 0,
    },
    minContribution: {
      type: Number,
      default: 1,
    },
    pricePerUnit: {
      type: Number,
      required: [true, 'Price per unit is required'],
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Open', 'Closed', 'Sold'],
      default: 'Pending', // Requires Admin approval
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    contributions: [poolContributionSchema],
    images: [{ type: String }],
  },
  { timestamps: true }
);

// Search index
poolSchema.index({ title: 'text', description: 'text', category: 'text' });

module.exports = mongoose.model('Pool', poolSchema);
