const mongoose = require('mongoose');

const urgentNeedSchema = new mongoose.Schema(
  {
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    servingsNeeded: {
      type: Number,
      required: true,
      min: 1,
    },
    dietaryType: {
      type: String,
      enum: ['veg', 'non-veg', 'vegan', 'any'],
      default: 'veg',
    },
    neededBy: {
      type: Date,
      required: true,
    },
    city: {
      type: String,
      trim: true,
      default: '',
    },
    pincode: {
      type: String,
      trim: true,
      default: '',
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['open', 'fulfilled', 'expired'],
      default: 'open',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('UrgentNeed', urgentNeedSchema);
