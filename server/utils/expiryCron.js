const cron = require('node-cron');
const FoodListing = require('../models/FoodListing');
const User = require('../models/User');
const { createNotification, notifyMultipleUsers } = require('./notificationService');

const runExpiryCheck = async (io) => {
  try {
    const now = new Date();
    const twoHoursFromNow = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    // 1. Mark expired listings as expired & compost eligible
    const expiredListings = await FoodListing.find({
      expiresAt: { $lte: now },
      status: { $in: ['available', 'partially_claimed'] },
    });

    if (expiredListings.length > 0) {
      const expiredIds = expiredListings.map((l) => l._id);
      await FoodListing.updateMany(
        { _id: { $in: expiredIds } },
        { $set: { status: 'expired', isCompostEligible: true } }
      );

      for (const listing of expiredListings) {
        await createNotification({
          io,
          recipientId: listing.donorId,
          type: 'expiring_soon',
          message: `Your listing "${listing.title}" has expired and was flagged for compost/bio-gas redirection.`,
          relatedEntityId: listing._id,
        });
      }
      console.log(`🕒 Cron: Marked ${expiredListings.length} listing(s) as expired & compost-eligible.`);
    }

    // 2. Emit expiring-soon alerts (within 2 hours)
    const expiringSoon = await FoodListing.find({
      expiresAt: { $gt: now, $lte: twoHoursFromNow },
      status: { $in: ['available', 'partially_claimed'] },
      expiringAlertSent: false,
    });

    if (expiringSoon.length > 0) {
      const ngos = await User.find({ role: 'ngo', isVerified: true, isSuspended: false }).select('_id');
      const ngoIds = ngos.map((n) => n._id);

      for (const listing of expiringSoon) {
        listing.expiringAlertSent = true;
        await listing.save();

        await createNotification({
          io,
          recipientId: listing.donorId,
          type: 'expiring_soon',
          message: `Alert: "${listing.title}" (${listing.remainingServings} servings) expires in less than 2 hours!`,
          relatedEntityId: listing._id,
        });

        if (ngoIds.length > 0) {
          await notifyMultipleUsers({
            io,
            recipientIds: ngoIds,
            type: 'expiring_soon',
            message: `Expiring soon: "${listing.title}" (${listing.remainingServings} servings) in ${listing.pickupAddress?.city || 'your area'}. Claim quickly!`,
            relatedEntityId: listing._id,
          });
        }
      }
    }
  } catch (error) {
    console.error('Expiry cron error:', error.message);
  }
};

const startExpiryCron = (io) => {
  // Run every 5 minutes
  cron.schedule('*/5 * * * *', () => {
    runExpiryCheck(io);
  });
  console.log('⏱️  Automated expiry checker cron scheduled (every 5 minutes).');
};

module.exports = { startExpiryCron, runExpiryCheck };
