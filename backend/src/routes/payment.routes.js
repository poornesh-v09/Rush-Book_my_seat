const express = require('express');
const router = express.Router();
const { verifyPayment, razorpayWebhook, getPaymentStatus, initiateRefund } = require('../controllers/payment.controller');
const { requireAuth, requireAdmin, requireRole } = require('../middleware/auth');

router.post('/verify', requireAuth, verifyPayment);
router.post('/webhook', razorpayWebhook);
router.get('/:bookingId/status', requireAuth, getPaymentStatus);
router.post('/:bookingId/refund', requireAdmin, requireRole('SUPER_ADMIN', 'OWNER'), initiateRefund);

module.exports = router;
