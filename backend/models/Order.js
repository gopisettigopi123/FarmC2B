const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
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
    quotation: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation' },
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement' },
    purchaseRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseRequest' },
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
    inventoryStatus: { type: String, enum: ['Reserved', 'Released'], default: 'Reserved' },
    inventoryReservedAt: { type: Date, default: Date.now },
    inventoryReleasedAt: Date,
    transportationCharge: { type: Number, min: 0, default: 0 },
    transportationStatus: { type: String, enum: ['Pending', 'Confirmed'], default: 'Pending' },
    finalAmount: { type: Number, min: 0 },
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
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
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
orderSchema.index(
  { quotation: 1 },
  { unique: true, partialFilterExpression: { quotation: { $type: 'objectId' } } }
);

module.exports = mongoose.model('Order', orderSchema);
