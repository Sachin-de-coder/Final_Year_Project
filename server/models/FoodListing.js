const mongoose = require('mongoose');

const addressSubSchema = new mongoose.Schema(
  {
    streetAddress: { type: String, required: true, trim: true },
    landmark: { type: String, trim: true, default: '' },
    city: { type: String, required: true, trim: true },
    state: { type: String, trim: true, default: '' },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const foodListingSchema = new mongoose.Schema(
  {
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Food title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      enum: ['cooked', 'raw', 'packaged', 'bakery'],
      required: true,
    },
    dietaryType: {
      type: String,
      enum: ['veg', 'non-veg', 'vegan'],
      required: true,
    },
    quantityServings: {
      type: Number,
      required: true,
      min: 1,
    },
    remainingServings: {
      type: Number,
      required: true,
      min: 0,
    },
    preparedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: [true, 'Expiry time is required'],
    },
    storageNote: {
      type: String,
      trim: true,
      default: '',
    },
    imageUrl: {
      type: String,
      default: '',
    },
    pickupAddress: {
      type: addressSubSchema,
      required: true,
    },
    contactPhone: {
      type: String,
      required: [true, 'Contact phone is required'],
      trim: true,
    },
    pickupInstructions: {
      type: String,
      trim: true,
      default: '',
    },
    pickupLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      accuracy: { type: Number, default: null },
      capturedAt: { type: Date, default: null },
    },
    status: {
      type: String,
      enum: ['available', 'partially_claimed', 'claimed', 'expired', 'cancelled'],
      default: 'available',
    },
    isCompostEligible: {
      type: Boolean,
      default: false,
    },
    expiringAlertSent: {
      type: Boolean,
      default: false,
    },
    isPriorityPickup: {
      type: Boolean,
      default: false,
    },
    priorityFeePaid: {
      type: Boolean,
      default: false,
    },
    deliveryFeeInr: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

foodListingSchema.index({ status: 1, expiresAt: 1 });
foodListingSchema.index({ 'pickupAddress.city': 1, 'pickupAddress.pincode': 1 });

module.exports = mongoose.model('FoodListing', foodListingSchema);
