const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: [1000, 'Comment cannot exceed 1000 characters'],
    },
    title: {
      type: String,
      maxlength: [100],
    },
  },
  { timestamps: true }
);

// One review per product per order per user
reviewSchema.index({ reviewer: 1, order: 1, product: 1 }, { unique: true });

// Recalculate average ratings after save/remove
reviewSchema.post('save', async function () {
  const Review = this.constructor;

  // 1. Update Farmer Stats
  const farmerStats = await Review.aggregate([
    { $match: { farmer: this.farmer } },
    { $group: { _id: '$farmer', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);

  if (farmerStats.length > 0) {
    await mongoose.model('User').findByIdAndUpdate(this.farmer, {
      averageRating: Math.round(farmerStats[0].avgRating * 10) / 10,
      totalReviews: farmerStats[0].count,
    });
  }

  // 2. Update Product Stats (if product ID is provided)
  if (this.product) {
    const productStats = await Review.aggregate([
      { $match: { product: this.product } },
      { $group: { _id: '$product', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    if (productStats.length > 0) {
      await mongoose.model('Product').findByIdAndUpdate(this.product, {
        averageRating: Math.round(productStats[0].avgRating * 10) / 10,
        totalReviews: productStats[0].count,
      });
    }
  }
});

module.exports = mongoose.model('Review', reviewSchema);
