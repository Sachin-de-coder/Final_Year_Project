const express = require('express');
const router = express.Router();
const {
  getAvailableCompost,
  getMyCompostListings,
  createCompostListing,
  markCompostPickedUp,
} = require('../controllers/compostController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', verifyToken, getAvailableCompost);
router.get('/my', verifyToken, getMyCompostListings);
router.post('/', verifyToken, authorizeRoles('donor', 'admin'), createCompostListing);
router.patch('/:id/pickup', verifyToken, authorizeRoles('compost_partner'), markCompostPickedUp);

module.exports = router;
