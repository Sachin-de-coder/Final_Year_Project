const FoodListing = require('../models/FoodListing');
const Donation = require('../models/Donation');
const User = require('../models/User');
const Feedback = require('../models/Feedback');
const { generateOTP } = require('../utils/otpGenerator');
const { createNotification, notifyMultipleUsers } = require('../utils/notificationService');
const { sendEmail } = require('../utils/mailer');

// @desc    Claim food listing (full or partial) atomically (NGO)
// @route   POST /api/donations/claim
const claimFood = async (req, res) => {
  try {
    const { listingId, claimedServings } = req.body;
    const servings = parseInt(claimedServings, 10);

    if (!listingId || Number.isNaN(servings) || servings < 1) {
      return res.status(400).json({ message: 'Valid listingId and claimedServings (>= 1) are required' });
    }

    const updatedListing = await FoodListing.findOneAndUpdate(
      {
        _id: listingId,
        status: { $in: ['available', 'partially_claimed'] },
        remainingServings: { $gte: servings },
        expiresAt: { $gt: new Date() },
      },
      {
        $inc: { remainingServings: -servings },
      },
      { new: true }
    );

    if (!updatedListing) {
      return res.status(409).json({
        message: 'Insufficient remaining servings, listing expired, or already claimed',
      });
    }

    updatedListing.status =
      updatedListing.remainingServings === 0 ? 'claimed' : 'partially_claimed';
    await updatedListing.save();

    const pickupOTP = generateOTP(6);
    const deliveryOTP = generateOTP(6);

    const dropAddress = {
      streetAddress: req.user.streetAddress || '',
      landmark: req.user.landmark || '',
      city: req.user.city || '',
      state: req.user.state || '',
      pincode: req.user.pincode || '',
    };

    const donation = await Donation.create({
      listingId: updatedListing._id,
      donorId: updatedListing.donorId,
      ngoId: req.user._id,
      claimedServings: servings,
      donorPhone: updatedListing.contactPhone,
      ngoPhone: req.user.phone,
      pickupAddress: updatedListing.pickupAddress,
      dropAddress,
      pickupLocation: {
        lat: updatedListing.pickupLocation?.lat || null,
        lng: updatedListing.pickupLocation?.lng || null,
      },
      dropLocation: {
        lat: req.user.currentLocation?.lat || null,
        lng: req.user.currentLocation?.lng || null,
      },
      pickupOTP,
      deliveryOTP,
      status: 'claimed',
      claimedAt: new Date(),
      isPriorityPickup: Boolean(updatedListing.isPriorityPickup && updatedListing.priorityFeePaid),
      deliveryFeeInr: updatedListing.deliveryFeeInr || 0,
    });

    const populatedDonation = await Donation.findById(donation._id)
      .populate('listingId')
      .populate('donorId', 'name phone streetAddress landmark city state pincode currentLocation');

    const io = req.app.get('io');

    await createNotification({
      io,
      recipientId: updatedListing.donorId,
      type: 'food_claimed',
      message: `${req.user.name} claimed ${servings} servings of "${updatedListing.title}". Contact: ${req.user.phone}.`,
      relatedEntityId: donation._id,
    });

    const volunteers = await User.find({ role: 'volunteer', isSuspended: false }).select('_id');
    if (volunteers.length > 0) {
      await notifyMultipleUsers({
        io,
        recipientIds: volunteers.map((v) => v._id),
        type: 'food_claimed',
        message: `New delivery task: ${servings} servings from ${updatedListing.pickupAddress.city} (${updatedListing.pickupAddress.pincode}) to ${req.user.name}.`,
        relatedEntityId: donation._id,
      });
    }

    if (io) {
      io.emit('donation_updated', donation);
    }

    res.status(201).json({
      donation: populatedDonation,
      listing: updatedListing,
      message: `Successfully claimed ${servings} servings`,
    });
  } catch (error) {
    console.error('Claim food error:', error);
    res.status(500).json({ message: error.message || 'Failed to claim food' });
  }
};

// @desc    Get NGO's claims
// @route   GET /api/donations/my-claims
const getMyClaims = async (req, res) => {
  try {
    const donations = await Donation.find({ ngoId: req.user._id })
      .populate('listingId')
      .populate('donorId', 'name phone streetAddress landmark city state pincode rating')
      .populate('volunteerId', 'name phone rating')
      .sort({ createdAt: -1 })
      .lean();

    const donationIds = donations.map((d) => d._id);
    const feedbacks = await Feedback.find({ donationId: { $in: donationIds } }).lean();
    const feedbackSet = new Set(feedbacks.map((f) => f.donationId.toString()));

    const enriched = donations.map((d) => ({
      ...d,
      hasFeedback: feedbackSet.has(d._id.toString()),
    }));

    res.json({ donations: enriched });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch your claims' });
  }
};

// @desc    Get available unassigned delivery tasks (Volunteer)
// @route   GET /api/donations/available-tasks
const getAvailableTasks = async (req, res) => {
  try {
    const tasks = await Donation.find({ status: 'claimed', volunteerId: null })
      .populate('listingId')
      .populate('donorId', 'name phone streetAddress landmark city state pincode')
      .populate('ngoId', 'name phone streetAddress landmark city state pincode')
      .sort({ isPriorityPickup: -1, createdAt: -1 })
      .lean();

    res.json({ tasks: tasks.filter((t) => t.listingId && t.donorId && t.ngoId) });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch available delivery tasks' });
  }
};

// @desc    Get volunteer's assigned & completed deliveries
// @route   GET /api/donations/my-deliveries
const getMyDeliveries = async (req, res) => {
  try {
    const deliveries = await Donation.find({ volunteerId: req.user._id })
      .populate('listingId')
      .populate('donorId', 'name phone streetAddress landmark city state pincode')
      .populate('ngoId', 'name phone streetAddress landmark city state pincode')
      .sort({ updatedAt: -1 })
      .select('-pickupOTP -deliveryOTP');

    res.json({ deliveries });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch deliveries' });
  }
};

// @desc    Volunteer accepts a delivery task atomically
// @route   POST /api/donations/:id/accept
const acceptTask = async (req, res) => {
  try {
    const donation = await Donation.findOneAndUpdate(
      { _id: req.params.id, status: 'claimed', volunteerId: null },
      { $set: { volunteerId: req.user._id, status: 'assigned' } },
      { new: true }
    )
      .populate('listingId', 'title pickupAddress pickupInstructions')
      .populate('donorId', 'name email phone')
      .populate('ngoId', 'name email phone');

    if (!donation) {
      return res.status(409).json({
        message: 'Task is no longer available or already accepted by another volunteer',
      });
    }

    const io = req.app.get('io');

    await createNotification({
      io,
      recipientId: donation.donorId._id,
      type: 'volunteer_assigned',
      message: `Volunteer ${req.user.name} (${req.user.phone}) accepted pickup for "${donation.listingId?.title}". Pickup OTP: ${donation.pickupOTP}`,
      relatedEntityId: donation._id,
    });

    await createNotification({
      io,
      recipientId: donation.ngoId._id,
      type: 'volunteer_assigned',
      message: `Volunteer ${req.user.name} (${req.user.phone}) is picking up "${donation.listingId?.title}". Delivery OTP: ${donation.deliveryOTP}`,
      relatedEntityId: donation._id,
    });

    if (donation.donorId?.email) {
      await sendEmail({
        to: donation.donorId.email,
        subject: `Volunteer Assigned - Pickup OTP: ${donation.pickupOTP}`,
        text: `Volunteer ${req.user.name} (${req.user.phone}) will pick up "${donation.listingId?.title}". Share Pickup OTP ${donation.pickupOTP} upon arrival.`,
      });
    }

    if (io) {
      io.emit('donation_updated', { _id: donation._id, status: 'assigned' });
    }

    const sanitized = donation.toObject();
    delete sanitized.pickupOTP;
    delete sanitized.deliveryOTP;

    res.json({ donation: sanitized, message: 'Delivery task accepted!' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to accept task' });
  }
};

// @desc    Volunteer verifies Donor's Pickup OTP -> marks picked_up
// @route   POST /api/donations/:id/verify-pickup
const verifyPickupOTP = async (req, res) => {
  try {
    const { otp } = req.body;
    const donation = await Donation.findOne({
      _id: req.params.id,
      volunteerId: req.user._id,
    }).populate('listingId', 'title');

    if (!donation) {
      return res.status(404).json({ message: 'Delivery task not found' });
    }

    if (donation.status !== 'assigned') {
      return res.status(400).json({ message: `Cannot verify pickup in status: ${donation.status}` });
    }

    if (donation.pickupOTP !== String(otp).trim()) {
      return res.status(400).json({ message: 'Invalid Pickup OTP. Please check with the Donor.' });
    }

    donation.status = 'picked_up';
    donation.pickedUpAt = new Date();
    await donation.save();

    const io = req.app.get('io');
    await createNotification({
      io,
      recipientId: donation.donorId,
      type: 'otp_handover',
      message: `Pickup confirmed for "${donation.listingId?.title}". Food is in transit!`,
      relatedEntityId: donation._id,
    });
    await createNotification({
      io,
      recipientId: donation.ngoId,
      type: 'otp_handover',
      message: `Volunteer has picked up "${donation.listingId?.title}" and is heading to your location.`,
      relatedEntityId: donation._id,
    });

    if (io) {
      io.emit('donation_updated', { _id: donation._id, status: 'picked_up' });
    }

    res.json({ message: 'Pickup OTP verified! Status updated to Picked Up.', status: donation.status });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify pickup OTP' });
  }
};

// @desc    Volunteer verifies NGO's Delivery OTP -> marks delivered & awards points
// @route   POST /api/donations/:id/verify-delivery
const verifyDeliveryOTP = async (req, res) => {
  try {
    const { otp } = req.body;
    const donation = await Donation.findOne({
      _id: req.params.id,
      volunteerId: req.user._id,
    }).populate('listingId', 'title');

    if (!donation) {
      return res.status(404).json({ message: 'Delivery task not found' });
    }

    if (donation.status !== 'picked_up') {
      return res.status(400).json({ message: `Cannot verify delivery in status: ${donation.status}` });
    }

    if (donation.deliveryOTP !== String(otp).trim()) {
      return res.status(400).json({ message: 'Invalid Delivery OTP. Please check with the NGO.' });
    }

    donation.status = 'delivered';
    donation.deliveredAt = new Date();
    await donation.save();

    const earnedPoints = 20 + donation.claimedServings;
    await User.findByIdAndUpdate(req.user._id, {
      $inc: {
        points: earnedPoints,
        deliveriesCompleted: 1,
        mealsTransported: donation.claimedServings,
      },
    });

    const io = req.app.get('io');
    await createNotification({
      io,
      recipientId: donation.donorId,
      type: 'otp_handover',
      message: `Delivered! ${donation.claimedServings} servings of "${donation.listingId?.title}" reached the NGO safely.`,
      relatedEntityId: donation._id,
    });
    await createNotification({
      io,
      recipientId: donation.ngoId,
      type: 'otp_handover',
      message: `Delivery completed for "${donation.listingId?.title}". Please submit food quality feedback!`,
      relatedEntityId: donation._id,
    });

    if (io) {
      io.emit('donation_updated', { _id: donation._id, status: 'delivered' });
    }

    res.json({
      message: `Delivery verified! You earned +${earnedPoints} points.`,
      earnedPoints,
      status: donation.status,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify delivery OTP' });
  }
};

// @desc    Volunteer leaderboard
// @route   GET /api/donations/leaderboard
const getVolunteerLeaderboard = async (req, res) => {
  try {
    const volunteers = await User.find({ role: 'volunteer', isSuspended: false })
      .select('name points deliveriesCompleted mealsTransported rating')
      .sort({ points: -1, deliveriesCompleted: -1 })
      .limit(20);

    res.json({ leaderboard: volunteers });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load leaderboard' });
  }
};

// @desc    Donor impact metrics, chart data & completed donations for certificates
// @route   GET /api/donations/donor-impact
const getDonorImpact = async (req, res) => {
  try {
    const completedDonations = await Donation.find({
      donorId: req.user._id,
      status: 'delivered',
    })
      .populate('listingId', 'title category dietaryType')
      .populate('ngoId', 'name city streetAddress')
      .sort({ deliveredAt: -1 });

    const totalMealsDonated = completedDonations.reduce((sum, d) => sum + d.claimedServings, 0);
    const wastePreventedKg = Number((totalMealsDonated * 0.4).toFixed(1));
    const co2SavedKg = Number((wastePreventedKg * 2.5).toFixed(1));

    const monthlyMap = {};
    completedDonations.forEach((d) => {
      const date = new Date(d.deliveredAt || d.createdAt);
      const label = date.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if (!monthlyMap[label]) {
        monthlyMap[label] = { month: label, meals: 0, wasteKg: 0 };
      }
      monthlyMap[label].meals += d.claimedServings;
      monthlyMap[label].wasteKg = Number((monthlyMap[label].meals * 0.4).toFixed(1));
    });

    const chartData = Object.values(monthlyMap).reverse();

    res.json({
      kpis: {
        totalMealsDonated,
        wastePreventedKg,
        co2SavedKg,
        completedCount: completedDonations.length,
      },
      chartData,
      completedDonations,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch donor impact' });
  }
};

module.exports = {
  claimFood,
  getMyClaims,
  getAvailableTasks,
  getMyDeliveries,
  acceptTask,
  verifyPickupOTP,
  verifyDeliveryOTP,
  getVolunteerLeaderboard,
  getDonorImpact,
};
