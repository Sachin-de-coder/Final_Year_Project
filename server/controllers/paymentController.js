const crypto = require('crypto');
const Payment = require('../models/Payment');
const Subscription = require('../models/Subscription');
const FoodListing = require('../models/FoodListing');
const Donation = require('../models/Donation');
const CompostListing = require('../models/CompostListing');
const User = require('../models/User');

const PLAN_PRICES = {
  free: 0,
  pro: 999,
  enterprise: 2999,
};

const makeCode = (prefix) => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${rand}`;
};

// @desc    Simulate a demo payment and execute follow-up action
// @route   POST /api/payments/demo-pay
const processDemoPayment = async (req, res) => {
  try {
    const {
      type,
      amountInr,
      paymentMethod,
      relatedEntityId,
      plan,
      billingCycle = 'monthly',
      purpose = '',
      donorName = '',
      donorEmail = '',
    } = req.body;

    if (!['monetary_donation', 'delivery_fee', 'saas_subscription', 'compost_order'].includes(type)) {
      return res.status(400).json({ message: 'Invalid payment type' });
    }

    if (!['demo_upi', 'demo_card', 'demo_netbanking'].includes(paymentMethod)) {
      return res.status(400).json({ message: 'Invalid demo payment method' });
    }

    const amount = Number(amountInr);
    if (Number.isNaN(amount) || amount <= 0) {
      return res.status(400).json({ message: 'Amount must be greater than 0' });
    }

    if (type !== 'monetary_donation' && !req.user) {
      return res.status(401).json({ message: 'Authentication required for this payment type' });
    }

    let platformFeeInr = 0;
    let netAmountInr = amount;

    if (type === 'compost_order') {
      platformFeeInr = Number((amount * 0.05).toFixed(2));
      netAmountInr = Number((amount - platformFeeInr).toFixed(2));
    } else if (type === 'delivery_fee' || type === 'saas_subscription') {
      platformFeeInr = amount;
      netAmountInr = amount;
    }

    const demoTransactionId = makeCode('TXN-DEMO');
    const receiptNumber = `RCPT-${new Date().getFullYear()}-${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    let resolvedEntityId = relatedEntityId || null;

    // Pre-validate entity before creating payment
    if (type === 'compost_order') {
      const compost = await CompostListing.findOneAndUpdate(
        { _id: relatedEntityId, status: 'available' },
        { $set: { status: 'sold', buyerId: req.user._id } },
        { new: true }
      );
      if (!compost) {
        return res.status(409).json({
          message: 'Compost listing is no longer available or already sold',
        });
      }
      resolvedEntityId = compost._id;
    }

    const payment = await Payment.create({
      userId: req.user?._id || null,
      type,
      relatedEntityId: resolvedEntityId,
      amountInr: amount,
      platformFeeInr,
      netAmountInr,
      paymentMethod,
      demoTransactionId,
      status: 'paid',
      receiptNumber,
      purpose,
      donorName: donorName || req.user?.name || 'Anonymous Supporter',
      donorEmail: donorEmail || req.user?.email || '',
    });

    // Execute follow-up actions
    if (type === 'saas_subscription') {
      const chosenPlan = ['pro', 'enterprise'].includes(plan) ? plan : 'pro';
      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + (billingCycle === 'yearly' ? 12 : 1));

      await Subscription.updateMany(
        { donorId: req.user._id, status: 'active' },
        { $set: { status: 'cancelled' } }
      );

      await Subscription.create({
        donorId: req.user._id,
        plan: chosenPlan,
        priceInr: PLAN_PRICES[chosenPlan] || amount,
        billingCycle,
        startDate,
        endDate,
        status: 'active',
        paymentId: payment._id,
      });

      await User.findByIdAndUpdate(req.user._id, {
        $set: {
          subscriptionPlan: chosenPlan,
          subscriptionExpiresAt: endDate,
        },
      });
    } else if (type === 'delivery_fee' && relatedEntityId) {
      await FoodListing.findByIdAndUpdate(relatedEntityId, {
        $set: { isPriorityPickup: true, priorityFeePaid: true, deliveryFeeInr: amount },
      });
      await Donation.updateMany(
        { listingId: relatedEntityId },
        { $set: { isPriorityPickup: true, deliveryFeeInr: amount } }
      );
    }

    res.status(201).json({
      payment,
      message: 'Simulated payment completed successfully',
    });
  } catch (error) {
    console.error('Demo payment error:', error);
    res.status(500).json({ message: error.message || 'Simulated payment failed' });
  }
};

// @desc    Get logged-in user's payment history
// @route   GET /api/payments/my-history
const getMyPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ payments });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load payment history' });
  }
};

module.exports = { processDemoPayment, getMyPaymentHistory };
