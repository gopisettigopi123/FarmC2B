const mongoose = require('mongoose');

const historySchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: ['submitted', 'countered', 'accepted', 'rejected', 'expired', 'converted'],
      required: true,
    },
    price: { type: Number, required: true, min: 0.01 },
    quantity: { type: Number, required: true, min: 1 },
    message: { type: String, trim: true, maxlength: 500 },
    expiresAt: Date,
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const confirmationSchema = new mongoose.Schema(
  {
    actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    version: { type: Number, required: true, min: 1 },
    confirmedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const quotationSchema = new mongoose.Schema(
  {
    requirement: { type: mongoose.Schema.Types.ObjectId, ref: 'Requirement' },
    purchaseRequest: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseRequest' },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    currentPrice: { type: Number, required: true, min: 0.01 },
    currentQuantity: { type: Number, required: true, min: 1 },
    currentOfferBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: { type: Date, required: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'expired', 'converted'],
      default: 'pending',
      index: true,
    },
    acceptedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    confirmedPrice: { type: Number, min: 0.01 },
    confirmedQuantity: { type: Number, min: 1 },
    agreementVersion: { type: Number, default: 1, min: 1 },
    confirmations: { type: [confirmationSchema], default: [] },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    history: { type: [historySchema], default: [] },
  },
  { timestamps: true }
);

quotationSchema.index(
  { requirement: 1, farmer: 1 },
  { unique: true, partialFilterExpression: { requirement: { $type: 'objectId' } } }
);
quotationSchema.index(
  { product: 1, buyer: 1 },
  { unique: true, partialFilterExpression: { product: { $type: 'objectId' } } }
);
quotationSchema.index(
  { purchaseRequest: 1 },
  { unique: true, partialFilterExpression: { purchaseRequest: { $type: 'objectId' } } }
);
quotationSchema.index({ buyer: 1, status: 1, updatedAt: -1 });
quotationSchema.index({ farmer: 1, status: 1, updatedAt: -1 });

module.exports = mongoose.model('Quotation', quotationSchema);
