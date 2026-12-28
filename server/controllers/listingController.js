const FoodListing = require('../models/FoodListing');
const Donation = require('../models/Donation');
const User = require('../models/User');
const { uploadFile } = require('../config/cloudinary');
const { notifyMultipleUsers } = require('../utils/notificationService');

const parseAddressInput = (body, user) => {
  let addr = body.pickupAddress;
  if (typeof addr === 'string') {
    try {
      addr = JSON.parse(addr);
    } catch {
      addr = null;
    }
  }
  return {
    streetAddress: addr?.streetAddress || body.streetAddress || user.streetAddress || '',
    landmark: addr?.landmark ?? body.landmark ?? user.landmark ?? '',
    city: addr?.city || body.city || user.city || '',
    state: addr?.state ?? body.state ?? user.state ?? '',
    pincode: addr?.pincode || body.pincode || user.pincode || '',
  };
};

// @desc    Create surplus food listing (Donor)
// @route   POST /api/listings
const createListing = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      dietaryType,
      quantityServings,
      preparedAt,
      expiresAt,
      storageNote,
      contactPhone,
      pickupInstructions,
      lat,
      lng,
      accuracy,
      capturedAt,
      isPriorityPickup,
    } = req.body;

    const pickupAddress = parseAddressInput(req.body, req.user);
    const phone = (contactPhone || req.user.phone || '').trim();

    if (
      !title ||
      !category ||
      !dietaryType ||
      !quantityServings ||
      !expiresAt ||
      !pickupAddress.streetAddress ||
      !pickupAddress.city ||
      !pickupAddress.pincode ||
      !phone
    ) {
      return res.status(400).json({
        message: 'Food details, street address, city, pincode, and contact phone are required',
      });
    }

    const servings = parseInt(quantityServings, 10);
    if (Number.isNaN(servings) || servings < 1) {
      return res.status(400).json({ message: 'Quantity servings must be at least 1' });
    }

    const expiryDate = new Date(expiresAt);
    if (expiryDate <= new Date()) {
      return res.status(400).json({ message: 'Expiry time must be in the future' });
    }

    let imageUrl = '';
    if (req.file) {
      imageUrl = await uploadFile(req.file, 'smart-food-waste/food');
    }

    const parsedLat = lat ? parseFloat(lat) : req.user.currentLocation?.lat || null;
    const parsedLng = lng ? parseFloat(lng) : req.user.currentLocation?.lng || null;
    const wantPriority = isPriorityPickup === true || isPriorityPickup === 'true';
    const deliveryFeeInr = wantPriority ? (servings > 40 ? 100 : 50) : 0;

    const listing = await FoodListing.create({
      donorId: req.user._id,
      title,
      description: description || '',
      category,
      dietaryType,
      quantityServings: servings,
      remainingServings: servings,
      preparedAt: preparedAt ? new Date(preparedAt) : new Date(),
      expiresAt: expiryDate,
      storageNote: storageNote || '',
      imageUrl,
      pickupAddress,
      contactPhone: phone,
      pickupInstructions: pickupInstructions || '',
      pickupLocation: {
        lat: Number.isNaN(parsedLat) ? null : parsedLat,
        lng: Number.isNaN(parsedLng) ? null : parsedLng,
        accuracy: accuracy ? parseFloat(accuracy) : null,
        capturedAt: capturedAt ? new Date(capturedAt) : parsedLat ? new Date() : null,
      },
      status: 'available',
      isPriorityPickup: wantPriority,
      priorityFeePaid: false,
      deliveryFeeInr,
    });

    // Notify verified NGOs in same city (or all verified NGOs if none in city)
    const io = req.app.get('io');
    try {
      let ngos = await User.find({
        role: 'ngo',
        isVerified: true,
        isSuspended: false,
        city: new RegExp(`^${pickupAddress.city}$`, 'i'),
      }).select('_id');

      if (ngos.length === 0) {
        ngos = await User.find({
          role: 'ngo',
          isVerified: true,
          isSuspended: false,
        }).select('_id');
      }

      if (ngos.length > 0) {
        await notifyMultipleUsers({
          io,
          recipientIds: ngos.map((n) => n._id),
          type: 'new_listing',
          message: `New surplus food: "${listing.title}" (${servings} ${listing.dietaryType} servings) in ${pickupAddress.city} (${pickupAddress.pincode}).`,
          relatedEntityId: listing._id,
        });
      }
      if (io) {
        io.emit('listing_created', listing);
      }
    } catch (notifErr) {
      console.error('NGO notification error:', notifErr.message);
    }

    res.status(201).json({ listing, message: 'Food listing posted successfully' });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({ message: error.message || 'Failed to create listing' });
  }
};

// @desc    Get donor's own listings with associated donations (for Pickup OTP)
// @route   GET /api/listings/my
const getMyListings = async (req, res) => {
  try {
    const listings = await FoodListing.find({ donorId: req.user._id })
      .sort({ createdAt: -1 })
      .lean();

    const listingIds = listings.map((l) => l._id);
    const donations = await Donation.find({ listingId: { $in: listingIds } })
      .populate('ngoId', 'name phone streetAddress landmark city state pincode')
      .populate('volunteerId', 'name phone rating')
      .sort({ createdAt: -1 })
      .lean();

    const donationsByListing = {};
    donations.forEach((d) => {
      const key = d.listingId.toString();
      if (!donationsByListing[key]) donationsByListing[key] = [];
      donationsByListing[key].push(d);
    });

    const enriched = listings.map((l) => ({
      ...l,
      donations: donationsByListing[l._id.toString()] || [],
    }));

    res.json({ listings: enriched });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch your listings' });
  }
};

// @desc    Filterable feed for available food listings by city, pincode, diet, category (NGO)
// @route   GET /api/listings?city=&pincode=&diet=&category=
const getAvailableListings = async (req, res) => {
  try {
    const { city, pincode, diet, category } = req.query;

    const query = {
      status: { $in: ['available', 'partially_claimed'] },
      remainingServings: { $gt: 0 },
      expiresAt: { $gt: new Date() },
    };

    if (city && city.trim()) {
      query['pickupAddress.city'] = new RegExp(city.trim(), 'i');
    }
    if (pincode && pincode.trim()) {
      query['pickupAddress.pincode'] = new RegExp(pincode.trim(), 'i');
    }
    if (diet && diet !== 'all') {
      query.dietaryType = diet;
    }
    if (category && category !== 'all') {
      query.category = category;
    }

    const listings = await FoodListing.find(query)
      .populate('donorId', 'name phone streetAddress landmark city state pincode rating isVerified')
      .sort({ isPriorityPickup: -1, expiresAt: 1 })
      .limit(60);

    res.json({ listings });
  } catch (error) {
    console.error('Available listings error:', error);
    res.status(500).json({ message: 'Failed to search available listings' });
  }
};

// @desc    Update unclaimed listing (Donor)
// @route   PUT /api/listings/:id
const updateListing = async (req, res) => {
  try {
    const listing = await FoodListing.findOne({
      _id: req.params.id,
      donorId: req.user._id,
    });

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.status !== 'available' || listing.remainingServings !== listing.quantityServings) {
      return res.status(400).json({
        message: 'Only completely unclaimed listings can be edited',
      });
    }

    const {
      title,
      description,
      category,
      dietaryType,
      quantityServings,
      expiresAt,
      storageNote,
      contactPhone,
      pickupInstructions,
    } = req.body;

    if (title) listing.title = title;
    if (description !== undefined) listing.description = description;
    if (category) listing.category = category;
    if (dietaryType) listing.dietaryType = dietaryType;
    if (storageNote !== undefined) listing.storageNote = storageNote;
    if (contactPhone) listing.contactPhone = contactPhone.trim();
    if (pickupInstructions !== undefined) listing.pickupInstructions = pickupInstructions;
    if (expiresAt) listing.expiresAt = new Date(expiresAt);

    if (req.body.streetAddress || req.body.city || req.body.pincode || req.body.pickupAddress) {
      listing.pickupAddress = parseAddressInput(req.body, req.user);
    }

    if (quantityServings) {
      const servings = parseInt(quantityServings, 10);
      if (servings >= 1) {
        listing.quantityServings = servings;
        listing.remainingServings = servings;
      }
    }

    await listing.save();
    res.json({ listing, message: 'Listing updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Failed to update listing' });
  }
};

// @desc    Cancel unclaimed listing (Donor)
// @route   DELETE /api/listings/:id
const cancelListing = async (req, res) => {
  try {
    const listing = await FoodListing.findOne({
      _id: req.params.id,
      donorId: req.user._id,
    });

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.status !== 'available' || listing.remainingServings !== listing.quantityServings) {
      return res.status(400).json({
        message: 'Cannot cancel a listing that has already been claimed',
      });
    }

    listing.status = 'cancelled';
    await listing.save();

    res.json({ message: 'Listing cancelled', listing });
  } catch (error) {
    res.status(500).json({ message: 'Failed to cancel listing' });
  }
};

module.exports = {
  createListing,
  getMyListings,
  getAvailableListings,
  updateListing,
  cancelListing,
};
