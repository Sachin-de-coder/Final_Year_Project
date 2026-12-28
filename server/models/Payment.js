const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: ['monetary_donation', 'delivery_fee', 'saas_subscription', 'compost_order'],
      required: true,
    },
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    amountInr: {
      type: Number,
      required: true,
      min: 1,
    },
    platformFeeInr: {
      type: Number,
      default: 0,
      min: 0,
    },
    netAmountInr: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: ['demo_upi', 'demo_card', 'demo_netbanking'],
      required: true,
    },
    demoTransactionId: {
      type: String,
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: ['paid', 'failed', 'refunded'],
      default: 'paid',
    },
    receiptNumber: {
      type: String,
      required: true,
      unique: true,
    },
    purpose: {
      type: String,
      default: '',
    },
    donorEmail: {
      type: String,
      default: '',
    },
    donorName: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ type: 1, status: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
