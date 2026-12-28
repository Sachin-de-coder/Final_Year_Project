const express = require('express');
const router = express.Router();
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

// @desc    Get donor's current subscription & history
// @route   GET /api/subscriptions/my
router.get('/my', verifyToken, authorizeRoles('donor'), async (req, res) => {
  try {
    const subscriptions = await Subscription.find({ donorId: req.user._id })
      .populate('paymentId', 'receiptNumber demoTransactionId amountInr createdAt')
      .sort({ createdAt: -1 });

    res.json({
      currentPlan: req.user.subscriptionPlan || 'free',
      expiresAt: req.user.subscriptionExpiresAt,
      subscriptions,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load subscription details' });
  }
});

// @desc    Downgrade to free plan
// @route   POST /api/subscriptions/cancel
router.post('/cancel', verifyToken, authorizeRoles('donor'), async (req, res) => {
  try {
    await Subscription.updateMany(
      { donorId: req.user._id, status: 'active' },
      { $set: { status: 'cancelled' } }
    );
    await User.findByIdAndUpdate(req.user._id, {
      $set: { subscriptionPlan: 'free', subscriptionExpiresAt: null },
    });
    res.json({ message: 'Switched back to Free plan' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to cancel subscription' });
  }
});

module.exports = router;
