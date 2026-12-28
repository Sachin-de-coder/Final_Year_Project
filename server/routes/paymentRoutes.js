const express = require('express');
const router = express.Router();
const { processDemoPayment, getMyPaymentHistory } = require('../controllers/paymentController');
const { verifyToken, optionalVerifyToken } = require('../middleware/authMiddleware');

router.post('/demo-pay', optionalVerifyToken, processDemoPayment);
router.get('/my-history', verifyToken, getMyPaymentHistory);

module.exports = router;
