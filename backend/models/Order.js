const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  name: { type: String, required: true },
  image: { type: String },
  price: { type: Number, required: true },
  quantity: { type: Number, required: true, min: 1 },
  priceUnit: { type: String },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
});

const orderSchema = new mongoose.Schema(
  {
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    checkoutKey: { type: String, maxlength: 100 },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: [orderItemSchema],
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['Pending', 'Accepted', 'Rejected', 'Shipped', 'Delivered', 'Cancelled', 'Harvested'],
      default: 'Pending',
    },
    isPreOrder: { type: Boolean, default: false },
    escrowStatus: {
      type: String,
      enum: ['None', 'Waiting', 'Locked', 'Released', 'Disputed', 'Refunded'],
      default: 'None',
    },
    paymentPhases: [
      {
        phase: { type: String, enum: ['Deposit', 'Final'] },
        amount: Number,
        isPaid: { type: Boolean, default: false },
        paidAt: Date,
        transactionId: String,
      }
    ],
    deliveryAddress: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      pincode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    paymentMethod: {
      type: String,
      enum: ['COD', 'Online'],
      default: 'COD',
    },
    isPaid: { type: Boolean, default: false },
    paidAt: { type: Date },
    isDelivered: { type: Boolean, default: false },
    deliveredAt: { type: Date },
    notes: { type: String },
    negotiatedPrice: { type: Number },
    cancelReason: { type: String },
    trackingInfo: { type: String },
  },
  { timestamps: true }
);

orderSchema.index(
  { buyer: 1, farmer: 1, checkoutKey: 1 },
  { unique: true, partialFilterExpression: { checkoutKey: { $type: 'string' } } }
);

module.exports = mongoose.model('Order', orderSchema);
