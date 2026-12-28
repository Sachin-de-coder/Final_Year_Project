const express = require('express');
const router = express.Router();
const {
  createListing,
  getMyListings,
  getAvailableListings,
  updateListing,
  cancelListing,
} = require('../controllers/listingController');
const { verifyToken, authorizeRoles, requireVerified } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', verifyToken, authorizeRoles('ngo', 'admin'), getAvailableListings);
router.get('/nearby', verifyToken, authorizeRoles('ngo', 'admin'), getAvailableListings);
router.get('/my', verifyToken, authorizeRoles('donor'), getMyListings);
router.post(
  '/',
  verifyToken,
  authorizeRoles('donor'),
  requireVerified,
  upload.single('image'),
  createListing
);
router.put('/:id', verifyToken, authorizeRoles('donor'), requireVerified, updateListing);
router.delete('/:id', verifyToken, authorizeRoles('donor'), cancelListing);

module.exports = router;
