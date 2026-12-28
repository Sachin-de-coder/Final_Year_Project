const mongoose = require('mongoose');

const addressSnapshotSchema = new mongoose.Schema(
  {
    streetAddress: { type: String, default: '' },
    landmark: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
  },
  { _id: false }
);

const donationSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FoodListing',
      required: true,
    },
    donorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ngoId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    volunteerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    claimedServings: {
      type: Number,
      required: true,
      min: 1,
    },
    donorPhone: { type: String, default: '' },
    ngoPhone: { type: String, default: '' },
    pickupAddress: { type: addressSnapshotSchema, default: () => ({}) },
    dropAddress: { type: addressSnapshotSchema, default: () => ({}) },
    pickupLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    dropLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    volunteerLiveLocation: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      updatedAt: { type: Date, default: null },
    },
    pickupOTP: {
      type: String,
      required: true,
    },
    deliveryOTP: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['claimed', 'assigned', 'picked_up', 'delivered', 'cancelled'],
      default: 'claimed',
    },
    claimedAt: {
      type: Date,
      default: Date.now,
    },
    pickedUpAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    flagReason: {
      type: String,
      default: '',
    },
    isPriorityPickup: {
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

donationSchema.index({ donorId: 1, status: 1 });
donationSchema.index({ ngoId: 1, status: 1 });
donationSchema.index({ volunteerId: 1, status: 1 });

module.exports = mongoose.model('Donation', donationSchema);
