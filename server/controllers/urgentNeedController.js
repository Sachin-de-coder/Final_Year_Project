const UrgentNeed = require('../models/UrgentNeed');
const User = require('../models/User');
const { notifyMultipleUsers } = require('../utils/notificationService');

// @desc    Create an urgent food requirement (NGO)
// @route   POST /api/urgent-needs
const createUrgentNeed = async (req, res) => {
  try {
    const { title, description, servingsNeeded, dietaryType, neededBy, city, pincode, contactPhone } =
      req.body;

    if (!title || !servingsNeeded || !neededBy) {
      return res.status(400).json({ message: 'Title, servings needed, and needed-by time are required' });
    }

    const needCity = city || req.user.city || '';
    const needPincode = pincode || req.user.pincode || '';
    const phone = contactPhone || req.user.phone || '';

    const urgentNeed = await UrgentNeed.create({
      ngoId: req.user._id,
      title,
      description: description || '',
      servingsNeeded: parseInt(servingsNeeded, 10),
      dietaryType: dietaryType || 'veg',
      neededBy: new Date(neededBy),
      city: needCity,
      pincode: needPincode,
      contactPhone: phone,
    });

    const io = req.app.get('io');

    try {
      let donors = await User.find({
        role: 'donor',
        isVerified: true,
        isSuspended: false,
        ...(needCity ? { city: new RegExp(`^${needCity}$`, 'i') } : {}),
      }).select('_id');

      if (donors.length === 0) {
        donors = await User.find({
          role: 'donor',
          isVerified: true,
          isSuspended: false,
        }).select('_id');
      }

      if (donors.length > 0) {
        await notifyMultipleUsers({
          io,
          recipientIds: donors.map((d) => d._id),
          type: 'urgent_need',
          message: `URGENT NEED from ${req.user.name} (${needCity}): "${title}" (${servingsNeeded} ${dietaryType || 'veg'} meals). Call: ${phone}`,
          relatedEntityId: urgentNeed._id,
        });
      }

      if (io) {
        io.emit('urgent_need_created', urgentNeed);
      }
    } catch (err) {
      console.error('Urgent need notify error:', err.message);
    }

    res.status(201).json({ urgentNeed, message: 'Urgent requirement broadcasted to donors' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to post urgent requirement' });
  }
};

// @desc    Get open urgent needs (or NGO's own urgent needs)
// @route   GET /api/urgent-needs
const getUrgentNeeds = async (req, res) => {
  try {
    const filter = {};
    if (req.query.mine === 'true') {
      filter.ngoId = req.user._id;
    } else {
      filter.status = 'open';
      filter.neededBy = { $gt: new Date() };
    }

    const needs = await UrgentNeed.find(filter)
      .populate('ngoId', 'name phone streetAddress landmark city state pincode')
      .sort({ neededBy: 1 });

    res.json({ urgentNeeds: needs });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch urgent needs' });
  }
};

// @desc    Update urgent need status (NGO)
// @route   PATCH /api/urgent-needs/:id
const updateUrgentNeedStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['open', 'fulfilled', 'expired'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const need = await UrgentNeed.findOneAndUpdate(
      { _id: req.params.id, ngoId: req.user._id },
      { $set: { status } },
      { new: true }
    );

    if (!need) {
      return res.status(404).json({ message: 'Urgent requirement not found' });
    }

    res.json({ urgentNeed: need, message: 'Status updated' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update urgent requirement' });
  }
};

module.exports = { createUrgentNeed, getUrgentNeeds, updateUrgentNeedStatus };
