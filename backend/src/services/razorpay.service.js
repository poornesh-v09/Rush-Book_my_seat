// ============================================================
// RAZORPAY SERVICE — Order creation & instance management
// ============================================================
const Razorpay = require('razorpay');
const logger = require('../utils/logger');

// ─── Get Razorpay instance (per-parlour keys or global) ──
const getRazorpayInstance = (parlour = null) => {
  const keyId = (parlour && parlour.razorpayKeyId) || process.env.RAZORPAY_KEY_ID;
  const keySecret = (parlour && parlour.razorpayKeySecret) || process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('Razorpay API keys not configured');
  }

  return new Razorpay({ key_id: keyId, key_secret: keySecret });
};

// ─── Create Razorpay Order ────────────────────────────────
exports.createRazorpayOrder = async ({ amount, currency = 'INR', receipt, notes = {} }, parlour = null) => {
  try {
    const razorpay = getRazorpayInstance(parlour);

    const order = await razorpay.orders.create({
      amount,      // Already in paise
      currency,
      receipt,
      notes,
      payment_capture: 1 // Auto-capture
    });

    logger.info(`Razorpay order created: ${order.id} for ₹${amount / 100}`);
    return order;
  } catch (err) {
    logger.error('Razorpay order creation failed:', err);
    throw err;
  }
};

// ─── Fetch Payment Details ────────────────────────────────
exports.fetchPayment = async (paymentId, parlour = null) => {
  const razorpay = getRazorpayInstance(parlour);
  return razorpay.payments.fetch(paymentId);
};

// ─── Initiate Refund ──────────────────────────────────────
exports.initiateRefund = async (paymentId, amount, notes = {}, parlour = null) => {
  const razorpay = getRazorpayInstance(parlour);
  return razorpay.payments.refund(paymentId, { amount, notes });
};

exports.getRazorpayInstance = getRazorpayInstance;
