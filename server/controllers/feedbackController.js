const Feedback = require('../models/Feedback');
const Donation = require('../models/Donation');
const User = require('../models/User');

// @desc    Submit feedback for a delivered donation (NGO -> Donor)
// @route   POST /api/feedback
const submitFeedback = async (req, res) => {
  try {
    const { donationId, rating, foodQualityScore, comments } = req.body;

    if (!donationId || !rating || !foodQualityScore) {
      return res.status(400).json({ message: 'Donation ID, rating, and food quality score are required' });
    }

    const donation = await Donation.findOne({
      _id: donationId,
      ngoId: req.user._id,
      status: 'delivered',
    });

    if (!donation) {
      return res.status(404).json({
        message: 'Delivered donation not found for your organization',
      });
    }

    const existing = await Feedback.findOne({ donationId });
    if (existing) {
      return res.status(400).json({ message: 'Feedback already submitted for this donation' });
    }

    const feedback = await Feedback.create({
      donationId,
      fromUserId: req.user._id,
      toUserId: donation.donorId,
      rating: Number(rating),
      foodQualityScore: Number(foodQualityScore),
      comments: comments || '',
    });

    // Update donor's average rating
    const donor = await User.findById(donation.donorId);
    if (donor) {
      const totalScore = donor.rating * donor.ratingCount + Number(rating);
      donor.ratingCount += 1;
      donor.rating = Number((totalScore / donor.ratingCount).toFixed(2));
      await donor.save();
    }

    res.status(201).json({ feedback, message: 'Thank you for your feedback!' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to submit feedback' });
  }
};

// @desc    Get feedback received by current user
// @route   GET /api/feedback/my
const getMyFeedback = async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ toUserId: req.user._id })
      .populate('fromUserId', 'name role')
      .populate({
        path: 'donationId',
        select: 'claimedServings deliveredAt listingId',
        populate: { path: 'listingId', select: 'title' },
      })
      .sort({ createdAt: -1 });

    res.json({ feedbacks });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch feedback' });
  }
};

module.exports = { submitFeedback, getMyFeedback };
