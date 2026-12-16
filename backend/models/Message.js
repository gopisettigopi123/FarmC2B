const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    conversationId: {
      type: String,
      required: true,
      index: true,
    },
    content: {
      type: String,
      required: true,
      maxlength: [2000, 'Message too long'],
    },
    messageType: {
      type: String,
      enum: ['text', 'offer', 'counter_offer', 'system', 'voice'],
      default: 'text',
    },
    // For offer/negotiation messages
    offerDetails: {
      productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
      productName: String,
      originalPrice: Number,
      offerPrice: Number,
      quantity: Number,
      status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected', 'countered'],
        default: 'pending',
      },
    },
    isRead: { type: Boolean, default: false },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Message', messageSchema);
