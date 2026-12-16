const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: ['Deposit', 'Final', 'Refund', 'Payout'],
      required: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'Completed', 'Failed', 'Stored'],
      default: 'Pending',
    },
    paymentMethod: {
      type: String,
      default: 'Online',
    },
    escrowAction: {
      type: String,
      enum: ['None', 'Locked', 'Released', 'Disputed'],
      default: 'None',
    },
    description: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);
