const express = require('express');
const router = express.Router();
const {
  createUrgentNeed,
  getUrgentNeeds,
  updateUrgentNeedStatus,
} = require('../controllers/urgentNeedController');
const { verifyToken, authorizeRoles, requireVerified } = require('../middleware/authMiddleware');

router.get('/', verifyToken, getUrgentNeeds);
router.post('/', verifyToken, authorizeRoles('ngo'), requireVerified, createUrgentNeed);
router.patch('/:id', verifyToken, authorizeRoles('ngo'), updateUrgentNeedStatus);

module.exports = router;
