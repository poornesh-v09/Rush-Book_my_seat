// ============================================================
// PAYMENT CONTROLLER — Razorpay Integration
// ============================================================
const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const { sendBookingConfirmation } = require('../services/notification.service');
const logger = require('../utils/logger');
const prisma = new PrismaClient();

exports.verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) return res.status(400).json({ success: false, message: 'Missing payment verification parameters' });
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { parlour: true, payments: true } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const keySecret = booking.parlour.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET;
    const expectedSignature = crypto.createHmac('sha256', keySecret).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
    if (expectedSignature !== razorpay_signature) { logger.warn(`Signature mismatch for booking ${bookingId}`); return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' }); }
    const existingPayment = booking.payments.find(p => p.razorpayOrderId === razorpay_order_id);
    if (existingPayment?.status === 'SUCCESS') return res.json({ success: true, message: 'Payment already verified', booking });
    const razorpay = new Razorpay({ key_id: booking.parlour.razorpayKeyId || process.env.RAZORPAY_KEY_ID, key_secret: keySecret });
    const paymentDetails = await razorpay.payments.fetch(razorpay_payment_id);
    await processPaymentSuccess({ bookingId, razorpayOrderId: razorpay_order_id, razorpayPaymentId: razorpay_payment_id, razorpaySignature: razorpay_signature, amountPaid: paymentDetails.amount / 100, method: paymentDetails.method });
    const updatedBooking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { parlour: { select: { name: true, address: true, phone: true } }, client: { select: { name: true, phone: true } }, slot: true, items: true } });
    res.json({ success: true, message: 'Payment verified! Your slot is confirmed.', booking: updatedBooking });
  } catch (err) { next(err); }
};

exports.razorpayWebhook = async (req, res, next) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const receivedSignature = req.headers['x-razorpay-signature'];
    const rawBody = req.body;
    const expectedSignature = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    if (expectedSignature !== receivedSignature) { logger.warn('Webhook signature FAILED'); return res.status(400).json({ success: false, message: 'Invalid webhook signature' }); }
    const event = JSON.parse(rawBody.toString());
    logger.info(`Webhook: ${event.event}`);
    switch (event.event) {
      case 'payment.captured': await handlePaymentCaptured(event.payload.payment.entity); break;
      case 'payment.failed': await handlePaymentFailed(event.payload.payment.entity); break;
      case 'refund.created': await handleRefundCreated(event.payload.refund.entity); break;
      default: logger.info(`Unhandled webhook: ${event.event}`);
    }
    res.status(200).json({ success: true });
  } catch (err) { logger.error('Webhook error:', err); res.status(200).json({ success: true }); }
};

async function handlePaymentCaptured(payment) {
  const paymentRecord = await prisma.payment.findUnique({ where: { razorpayOrderId: payment.order_id } });
  if (!paymentRecord) { logger.warn(`No payment record for order: ${payment.order_id}`); return; }
  if (paymentRecord.status === 'SUCCESS') { logger.info(`Already processed: ${payment.order_id}`); return; }
  await processPaymentSuccess({ bookingId: paymentRecord.bookingId, razorpayOrderId: payment.order_id, razorpayPaymentId: payment.id, amountPaid: payment.amount / 100, method: payment.method, fromWebhook: true });
}

async function processPaymentSuccess({ bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature, amountPaid, method, fromWebhook = false }) {
  await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({ where: { id: bookingId }, include: { slot: true } });
    if (!booking) throw new Error(`Booking ${bookingId} not found`);
    const newAmountPaid = parseFloat(booking.amountPaid) + amountPaid;
    const newBalanceDue = parseFloat(booking.totalAmount) - newAmountPaid;
    const paymentStatus = newBalanceDue <= 0 ? 'FULLY_PAID' : 'ADVANCE_PAID';
    await tx.payment.updateMany({ where: { razorpayOrderId }, data: { razorpayPaymentId, ...(razorpaySignature && { razorpaySignature }), status: 'SUCCESS', method, updatedAt: new Date() } });
    await tx.booking.update({ where: { id: bookingId }, data: { status: 'CONFIRMED', amountPaid: newAmountPaid, balanceDue: Math.max(0, newBalanceDue), paymentStatus } });
    await tx.slot.update({ where: { id: booking.slotId }, data: { status: 'BOOKED', lockedUntil: null } });
    logger.info(`✅ Booking ${bookingId} CONFIRMED. Paid: ₹${newAmountPaid}, Balance: ₹${Math.max(0, newBalanceDue)}`);
  });
  try {
    const updatedBooking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { parlour: { select: { name: true, phone: true } }, client: { select: { name: true, phone: true, email: true } }, slot: true, items: true } });
    await sendBookingConfirmation(updatedBooking);
  } catch (notifErr) { logger.error('Notification failed:', notifErr); }
}

async function handlePaymentFailed(payment) {
  const paymentRecord = await prisma.payment.findUnique({ where: { razorpayOrderId: payment.order_id } });
  if (!paymentRecord) return;
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({ where: { razorpayOrderId: payment.order_id }, data: { status: 'FAILED', failureReason: payment.error_description || 'Payment failed' } });
    const booking = await tx.booking.findUnique({ where: { id: paymentRecord.bookingId } });
    if (booking && booking.status === 'PAYMENT_INITIATED') {
      await tx.booking.update({ where: { id: paymentRecord.bookingId }, data: { status: 'PENDING' } });
      await tx.slot.update({ where: { id: booking.slotId }, data: { status: 'AVAILABLE', lockedUntil: null } });
    }
  });
  logger.info(`❌ Payment failed for order ${payment.order_id}`);
}

async function handleRefundCreated(refund) {
  await prisma.payment.updateMany({ where: { razorpayPaymentId: refund.payment_id }, data: { refundId: refund.id, refundAmount: refund.amount / 100, status: 'REFUNDED' } });
  logger.info(`💸 Refund ${refund.id}: ₹${refund.amount / 100}`);
}

exports.getPaymentStatus = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const [payments, booking] = await Promise.all([
      prisma.payment.findMany({ where: { bookingId }, orderBy: { createdAt: 'desc' } }),
      prisma.booking.findUnique({ where: { id: bookingId }, select: { paymentStatus: true, amountPaid: true, balanceDue: true, totalAmount: true } })
    ]);
    res.json({ success: true, payments, summary: booking });
  } catch (err) { next(err); }
};

exports.initiateRefund = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const { amount, reason } = req.body;
    const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { parlour: true, payments: { where: { status: 'SUCCESS' } } } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (!booking.payments.length) return res.status(400).json({ success: false, message: 'No successful payments to refund' });
    const payment = booking.payments[0];
    const razorpay = new Razorpay({ key_id: booking.parlour.razorpayKeyId || process.env.RAZORPAY_KEY_ID, key_secret: booking.parlour.razorpayKeySecret || process.env.RAZORPAY_KEY_SECRET });
    const refundAmount = amount ? Math.round(amount * 100) : Math.round(parseFloat(payment.amount) * 100);
    const refund = await razorpay.payments.refund(payment.razorpayPaymentId, { amount: refundAmount, notes: { reason: reason || 'Booking cancellation', bookingId } });
    logger.info(`Refund initiated: ${refund.id} for ₹${refundAmount / 100}`);
    res.json({ success: true, message: 'Refund initiated successfully', refundId: refund.id, refundAmount: refundAmount / 100 });
  } catch (err) { next(err); }
};
