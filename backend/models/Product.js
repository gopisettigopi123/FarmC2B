const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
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
    cropVariety: { type: String, trim: true, maxlength: 120 },
    qualityGrade: { type: String, trim: true, maxlength: 80 },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    priceUnit: {
      type: String,
      default: 'kg',
      enum: ['kg', 'quintal', 'ton', 'piece', 'dozen', 'box', 'liter'],
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [0, 'Quantity cannot be negative'],
    },
    images: [
      {
        type: String,
      },
    ],
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    location: {
      type: String,
      trim: true,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    status: { type: String, enum: ['draft', 'active', 'paused', 'upcoming_harvest', 'sold_out', 'archived'], default: 'active', index: true },
    negotiable: { type: Boolean, default: true },
    isOrganic: {
      type: Boolean,
      default: false,
    },
    harvestDate: {
      type: Date,
    },
    expiryDate: {
      type: Date,
    },
    minimumOrderQuantity: {
      type: Number,
      default: 1,
    },
    tags: [String],
    isPreOrder: { type: Boolean, default: false },
    expectedHarvestDate: { type: Date },
    depositPercentage: { type: Number, default: 20, min: 0, max: 100 },
    averageRating: { type: Number, default: 0 },
    totalReviews: { type: Number, default: 0 },
    soldCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Text index for search
productSchema.index({ name: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('Product', productSchema);
