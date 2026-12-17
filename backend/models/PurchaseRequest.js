const mongoose = require('mongoose');

const requestItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  quantity: { type: Number, required: true, min: 1 },
  unit: { type: String, required: true, trim: true },
  offeredPrice: { type: Number, required: true, min: 0.01 },
  productValue: { type: Number, required: true, min: 0.01 },
}, { _id: false });

const addressSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  phone: { type: String, required: true, trim: true, maxlength: 30 },
  street: { type: String, required: true, trim: true, maxlength: 240 },
  city: { type: String, required: true, trim: true, maxlength: 100 },
  state: { type: String, required: true, trim: true, maxlength: 100 },
  pincode: { type: String, required: true, trim: true, maxlength: 20 },
  country: { type: String, default: 'India', trim: true, maxlength: 80 },
  lat: { type: Number, min: -90, max: 90 },
  lng: { type: Number, min: -180, max: 180 },
}, { _id: false });

const purchaseRequestSchema = new mongoose.Schema({
  buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  farmer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: { type: [requestItemSchema], required: true, validate: [(items) => items.length > 0, 'At least one product is required'] },
  deliveryAddress: { type: addressSchema, required: true },
  preferredDeliveryDate: Date,
  qualityRequirements: { type: String, trim: true, maxlength: 1000 },
  additionalRequirements: { type: String, trim: true, maxlength: 2000 },
  status: { type: String, enum: ['Submitted', 'Under Review', 'Negotiating', 'Offer Accepted', 'Converted to Order', 'Rejected', 'Withdrawn', 'Expired'], default: 'Submitted', index: true },
  idempotencyKey: { type: String, trim: true, maxlength: 120 },
  history: [{ status: String, actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, note: String, createdAt: { type: Date, default: Date.now } }],
  expiresAt: { type: Date, default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), index: true },
}, { timestamps: true });

purchaseRequestSchema.index({ buyer: 1, createdAt: -1 });
purchaseRequestSchema.index({ farmer: 1, status: 1, createdAt: -1 });
purchaseRequestSchema.index({ buyer: 1, idempotencyKey: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model('PurchaseRequest', purchaseRequestSchema);
