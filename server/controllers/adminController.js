const User = require('../models/User');
const FoodListing = require('../models/FoodListing');
const Donation = require('../models/Donation');
const Payment = require('../models/Payment');
const { createNotification } = require('../utils/notificationService');
const { sendEmail } = require('../utils/mailer');

// @desc    Public aggregate stats for Landing Page
// @route   GET /api/admin/public-stats
const getPublicStats = async (req, res) => {
  try {
    const [deliveredDonations, donorCount, ngoCount, volunteerCount] = await Promise.all([
      Donation.find({ status: 'delivered' }).select('claimedServings'),
      User.countDocuments({ role: 'donor', isVerified: true }),
      User.countDocuments({ role: 'ngo', isVerified: true }),
      User.countDocuments({ role: 'volunteer' }),
    ]);

    const mealsRescued = deliveredDonations.reduce((sum, d) => sum + d.claimedServings, 0);
    const wasteDivertedKg = Number((mealsRescued * 0.4).toFixed(1));
    const co2SavedKg = Number((wasteDivertedKg * 2.5).toFixed(1));

    res.json({
      mealsRescued,
      wasteDivertedKg,
      co2SavedKg,
      activePartners: donorCount + ngoCount,
      volunteersCount: volunteerCount,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load public stats' });
  }
};

// @desc    Platform-wide analytics for Admin dashboard
// @route   GET /api/admin/analytics
const getAnalytics = async (req, res) => {
  try {
    const [
      totalUsers,
      pendingVerifications,
      totalListings,
      expiredListings,
      activeDonations,
      deliveredDonations,
      allListings,
    ] = await Promise.all([
      User.countDocuments({ role: { $ne: 'admin' } }),
      User.countDocuments({ verificationStatus: 'pending', role: { $in: ['donor', 'ngo'] } }),
      FoodListing.countDocuments(),
      FoodListing.countDocuments({ status: 'expired' }),
      Donation.countDocuments({ status: { $in: ['claimed', 'assigned', 'picked_up'] } }),
      Donation.find({ status: 'delivered' }).select('claimedServings deliveredAt createdAt'),
      FoodListing.find().select('category quantityServings'),
    ]);

    const mealsDelivered = deliveredDonations.reduce((sum, d) => sum + d.claimedServings, 0);
    const wasteDivertedKg = Number((mealsDelivered * 0.4).toFixed(1));
    const expiredRate =
      totalListings > 0 ? Number(((expiredListings / totalListings) * 100).toFixed(1)) : 0;

    // Monthly trend
    const trendMap = {};
    deliveredDonations.forEach((d) => {
      const date = new Date(d.deliveredAt || d.createdAt);
      const key = date.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if (!trendMap[key]) trendMap[key] = { month: key, meals: 0, deliveries: 0 };
      trendMap[key].meals += d.claimedServings;
      trendMap[key].deliveries += 1;
    });

    // Category breakdown
    const categoryMap = {};
    allListings.forEach((l) => {
      categoryMap[l.category] = (categoryMap[l.category] || 0) + l.quantityServings;
    });
    const categoryBreakdown = Object.entries(categoryMap).map(([name, servings]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      servings,
    }));

    res.json({
      kpis: {
        totalUsers,
        pendingVerifications,
        activeDonations,
        mealsDelivered,
        wasteDivertedKg,
        expiredRate,
      },
      monthlyTrend: Object.values(trendMap).reverse(),
      categoryBreakdown,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load analytics' });
  }
};

// @desc    Get pending Donor/NGO verifications
// @route   GET /api/admin/verifications
const getPendingVerifications = async (req, res) => {
  try {
    const users = await User.find({
      role: { $in: ['donor', 'ngo'] },
      verificationStatus: 'pending',
    })
      .select('-password')
      .sort({ createdAt: 1 });

    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load pending verifications' });
  }
};

// @desc    Approve or reject Donor/NGO verification
// @route   PATCH /api/admin/verifications/:id
const updateVerificationStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          verificationStatus: status,
          isVerified: status === 'approved',
        },
      },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const io = req.app.get('io');
    await createNotification({
      io,
      recipientId: user._id,
      type: 'verification_update',
      message:
        status === 'approved'
          ? 'Your organization account has been verified! You now have full portal access.'
          : 'Your verification request was rejected. Please contact support or update your documents.',
    });

    await sendEmail({
      to: user.email,
      subject: `Account Verification ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      text: `Hello ${user.name}, your Smart Food Waste Portal account verification status is now: ${status}.`,
    });

    res.json({ user, message: `User verification ${status}` });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update verification status' });
  }
};

// @desc    Get all users with search & role filter
// @route   GET /api/admin/users
const getUsers = async (req, res) => {
  try {
    const { search, role } = req.query;
    const query = { role: { $ne: 'admin' } };

    if (role && role !== 'all') {
      query.role = role;
    }
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch users' });
  }
};

// @desc    Suspend or reactivate user account
// @route   PATCH /api/admin/users/:id/suspend
const toggleUserSuspension = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user || user.role === 'admin') {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isSuspended = !user.isSuspended;
    await user.save();

    res.json({
      user,
      message: user.isSuspended ? 'User suspended' : 'User reactivated',
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update user status' });
  }
};

// @desc    Get all donations for Admin monitor
// @route   GET /api/admin/donations
const getAllDonations = async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate('listingId', 'title category dietaryType expiresAt')
      .populate('donorId', 'name email')
      .populate('ngoId', 'name email')
      .populate('volunteerId', 'name email')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ donations });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch donations' });
  }
};

// @desc    Flag or unflag an overdue/disputed donation
// @route   PATCH /api/admin/donations/:id/flag
const flagDonation = async (req, res) => {
  try {
    const { isFlagged, flagReason } = req.body;
    const donation = await Donation.findByIdAndUpdate(
      req.params.id,
      { $set: { isFlagged: Boolean(isFlagged), flagReason: flagReason || '' } },
      { new: true }
    );

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    res.json({ donation, message: 'Donation flag updated' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to flag donation' });
  }
};

// @desc    Export donations impact data to CSV
// @route   GET /api/admin/export-csv
const exportDonationsCSV = async (req, res) => {
  try {
    const donations = await Donation.find()
      .populate('listingId', 'title category dietaryType')
      .populate('donorId', 'name email')
      .populate('ngoId', 'name email')
      .populate('volunteerId', 'name')
      .sort({ createdAt: -1 });

    const headers = [
      'DonationID',
      'FoodTitle',
      'Category',
      'Diet',
      'Servings',
      'WasteDivertedKg',
      'Donor',
      'NGO',
      'Volunteer',
      'Status',
      'ClaimedAt',
      'DeliveredAt',
    ];

    const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const rows = donations.map((d) => [
      d._id,
      d.listingId?.title || 'N/A',
      d.listingId?.category || 'N/A',
      d.listingId?.dietaryType || 'N/A',
      d.claimedServings,
      (d.claimedServings * 0.4).toFixed(1),
      d.donorId?.name || 'N/A',
      d.ngoId?.name || 'N/A',
      d.volunteerId?.name || 'Unassigned',
      d.status,
      d.claimedAt ? new Date(d.claimedAt).toISOString() : '',
      d.deliveredAt ? new Date(d.deliveredAt).toISOString() : '',
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="smart-food-impact-report.csv"');
    res.send(csvContent);
  } catch (error) {
    res.status(500).json({ message: 'Failed to export CSV' });
  }
};

// @desc    Get expired/compost-eligible listings + bio-gas/compost partner directory
// @route   GET /api/admin/compost
const getCompostDirectory = async (req, res) => {
  try {
    const compostListings = await FoodListing.find({
      $or: [{ isCompostEligible: true }, { status: 'expired' }],
    })
      .populate('donorId', 'name phone address')
      .sort({ expiresAt: -1 })
      .limit(50);

    const partners = [
      {
        id: 'cp-1',
        name: 'GreenEarth Bio-Gas & Composting Plant',
        type: 'Bio-Gas Digester',
        address: 'Plot 42, Peenya Industrial Area, Bengaluru',
        phone: '+91 98450 11223',
        capacityPerDayKg: 2500,
        acceptedTypes: ['Cooked food', 'Vegetable waste', 'Bakery'],
      },
      {
        id: 'cp-2',
        name: 'UrbanSoil Organic Vermicompost Collective',
        type: 'Aerobic Composting',
        address: '18, Whitefield Main Rd, Bengaluru',
        phone: '+91 98450 44556',
        capacityPerDayKg: 1200,
        acceptedTypes: ['Raw produce', 'Packaged expired', 'Bakery'],
      },
      {
        id: 'cp-3',
        name: 'EcoVolt Clean Energy Bio-Methanation',
        type: 'Bio-Methanation',
        address: '7, Electronic City Phase 2, Bengaluru',
        phone: '+91 98450 77889',
        capacityPerDayKg: 5000,
        acceptedTypes: ['All organic food waste'],
      },
    ];

    res.json({ compostListings, partners });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load compost directory' });
  }
};

// @desc    Admin revenue analytics across all 4 streams
// @route   GET /api/admin/revenue
const getRevenueAnalytics = async (req, res) => {
  try {
    const payments = await Payment.find({ status: 'paid' })
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 });

    const byStream = {
      monetary_donation: 0,
      delivery_fee: 0,
      saas_subscription: 0,
      compost_order: 0,
    };

    let totalRevenueInr = 0;
    let totalPlatformCommissionInr = 0;
    const monthlyMap = {};

    payments.forEach((p) => {
      byStream[p.type] = (byStream[p.type] || 0) + p.amountInr;
      totalRevenueInr += p.amountInr;
      totalPlatformCommissionInr += p.platformFeeInr || 0;

      const label = new Date(p.createdAt).toLocaleString('en-US', {
        month: 'short',
        year: '2-digit',
      });
      if (!monthlyMap[label]) {
        monthlyMap[label] = { month: label, revenue: 0, count: 0 };
      }
      monthlyMap[label].revenue += p.amountInr;
      monthlyMap[label].count += 1;
    });

    const streamChartData = [
      { name: 'Monetary Donations', key: 'monetary_donation', amount: byStream.monetary_donation },
      { name: 'Priority Delivery Fees', key: 'delivery_fee', amount: byStream.delivery_fee },
      { name: 'SaaS Subscriptions', key: 'saas_subscription', amount: byStream.saas_subscription },
      { name: 'Compost Marketplace', key: 'compost_order', amount: byStream.compost_order },
    ];

    res.json({
      kpis: {
        totalRevenueInr,
        totalPlatformCommissionInr,
        byStream,
        transactionCount: payments.length,
      },
      streamChartData,
      monthlyChartData: Object.values(monthlyMap).reverse(),
      transactions: payments,
    });
  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({ message: 'Failed to load revenue analytics' });
  }
};

module.exports = {
  getPublicStats,
  getAnalytics,
  getPendingVerifications,
  updateVerificationStatus,
  getUsers,
  toggleUserSuspension,
  getAllDonations,
  flagDonation,
  exportDonationsCSV,
  getCompostDirectory,
  getRevenueAnalytics,
};
