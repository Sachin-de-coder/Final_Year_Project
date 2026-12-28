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

const compostListingSchema = new mongoose.Schema(
  {
    sourceListingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodListing',
      default: null,
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    estimatedWeightKg: {
      type: Number,
      required: true,
      min: 1,
    },
    pricePerKgInr: {
      type: Number,
      required: true,
      min: 1,
    },
    totalPriceInr: {
      type: Number,
      required: true,
      min: 1,
    },
    pickupAddress: {
      type: addressSubSchema,
      required: true,
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    pickupLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    status: {
      type: String,
      enum: ['available', 'sold', 'picked_up'],
      default: 'available',
    },
  },
  { timestamps: true }
);

compostListingSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('CompostListing', compostListingSchema);
