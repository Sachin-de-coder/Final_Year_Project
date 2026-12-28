const express = require('express');
const router = express.Router();
const {
  claimFood,
  getMyClaims,
  getAvailableTasks,
  getMyDeliveries,
  acceptTask,
  verifyPickupOTP,
  verifyDeliveryOTP,
  getVolunteerLeaderboard,
  getDonorImpact,
} = require('../controllers/donationController');
const { verifyToken, authorizeRoles, requireVerified } = require('../middleware/authMiddleware');

// Donor
router.get('/donor-impact', verifyToken, authorizeRoles('donor'), getDonorImpact);

// NGO
router.post('/claim', verifyToken, authorizeRoles('ngo'), requireVerified, claimFood);
router.get('/my-claims', verifyToken, authorizeRoles('ngo'), getMyClaims);

// Volunteer
router.get('/available-tasks', verifyToken, authorizeRoles('volunteer'), getAvailableTasks);
router.get('/my-deliveries', verifyToken, authorizeRoles('volunteer'), getMyDeliveries);
router.post('/:id/accept', verifyToken, authorizeRoles('volunteer'), acceptTask);
router.post('/:id/verify-pickup', verifyToken, authorizeRoles('volunteer'), verifyPickupOTP);
router.post('/:id/verify-delivery', verifyToken, authorizeRoles('volunteer'), verifyDeliveryOTP);

// Leaderboard (accessible to logged-in users)
router.get('/leaderboard', verifyToken, getVolunteerLeaderboard);

module.exports = router;
