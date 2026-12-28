const CompostListing = require('../models/CompostListing');
const FoodListing = require('../models/FoodListing');

// @desc    List available compost/bio-gas bulk waste listings
// @route   GET /api/compost
const getAvailableCompost = async (req, res) => {
  try {
    const listings = await CompostListing.find({ status: 'available' })
      .populate('donorId', 'name phone streetAddress landmark city state pincode')
      .sort({ createdAt: -1 });

    res.json({ listings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load compost marketplace' });
  }
};

// @desc    Get donor's listed compost batches or compost partner's purchases
// @route   GET /api/compost/my
const getMyCompostListings = async (req, res) => {
  try {
    const filter =
      req.user.role === 'compost_partner'
        ? { buyerId: req.user._id }
        : { donorId: req.user._id };

    const listings = await CompostListing.find(filter)
      .populate('donorId', 'name phone streetAddress landmark city state pincode')
      .populate('buyerId', 'name phone streetAddress landmark city state pincode')
      .sort({ createdAt: -1 });

    res.json({ listings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load your compost records' });
  }
};

// @desc    Create a compost listing (from expired FoodListing or direct kitchen waste)
// @route   POST /api/compost
const createCompostListing = async (req, res) => {
  try {
    const {
      sourceListingId,
      title,
      estimatedWeightKg,
      pricePerKgInr,
      pickupAddress,
      streetAddress,
      landmark,
      city,
      state,
      pincode,
      contactPhone,
      lat,
      lng,
    } = req.body;

    const weight = Number(estimatedWeightKg);
    const rate = Number(pricePerKgInr);

    const structuredAddress = {
      streetAddress: pickupAddress?.streetAddress || streetAddress || req.user.streetAddress || '',
      landmark: pickupAddress?.landmark ?? landmark ?? req.user.landmark ?? '',
      city: pickupAddress?.city || city || req.user.city || '',
      state: pickupAddress?.state ?? state ?? req.user.state ?? '',
      pincode: pickupAddress?.pincode || pincode || req.user.pincode || '',
    };

    if (
      !title ||
      Number.isNaN(weight) ||
      weight < 1 ||
      Number.isNaN(rate) ||
      rate < 1 ||
      !structuredAddress.streetAddress ||
      !structuredAddress.city ||
      !structuredAddress.pincode
    ) {
      return res.status(400).json({
        message: 'Title, weight, rate, street address, city, and pincode are required',
      });
    }

    const totalPriceInr = Number((weight * rate).toFixed(2));
    const parsedLat = lat ? parseFloat(lat) : req.user.currentLocation?.lat || null;
    const parsedLng = lng ? parseFloat(lng) : req.user.currentLocation?.lng || null;

    const listing = await CompostListing.create({
      sourceListingId: sourceListingId || null,
      donorId: req.user._id,
      title,
      estimatedWeightKg: weight,
      pricePerKgInr: rate,
      totalPriceInr,
      pickupAddress: structuredAddress,
      contactPhone: (contactPhone || req.user.phone || '').trim(),
      pickupLocation: {
        lat: Number.isNaN(parsedLat) ? null : parsedLat,
        lng: Number.isNaN(parsedLng) ? null : parsedLng,
      },
      status: 'available',
    });

    if (sourceListingId) {
      await FoodListing.findByIdAndUpdate(sourceListingId, {
        $set: { isCompostEligible: false },
      });
    }

    res.status(201).json({ listing, message: 'Waste batch listed on Compost Marketplace' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to create compost listing' });
  }
};

// @desc    Mark purchased compost batch as picked up
// @route   PATCH /api/compost/:id/pickup
const markCompostPickedUp = async (req, res) => {
  try {
    const listing = await CompostListing.findOneAndUpdate(
      { _id: req.params.id, buyerId: req.user._id, status: 'sold' },
      { $set: { status: 'picked_up' } },
      { new: true }
    );

    if (!listing) {
      return res.status(404).json({ message: 'Sold compost listing not found' });
    }

    res.json({ listing, message: 'Marked as picked up!' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update compost listing' });
  }
};

module.exports = {
  getAvailableCompost,
  getMyCompostListings,
  createCompostListing,
  markCompostPickedUp,
};
