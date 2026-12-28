const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/adminController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/public-stats', getPublicStats);

// Protected Admin routes
router.use(verifyToken, authorizeRoles('admin'));

router.get('/analytics', getAnalytics);
router.get('/verifications', getPendingVerifications);
router.patch('/verifications/:id', updateVerificationStatus);
router.get('/users', getUsers);
router.patch('/users/:id/suspend', toggleUserSuspension);
router.get('/donations', getAllDonations);
router.patch('/donations/:id/flag', flagDonation);
router.get('/export-csv', exportDonationsCSV);
router.get('/compost', getCompostDirectory);
router.get('/revenue', getRevenueAnalytics);

module.exports = router;
