// ============================================================
// NOTIFICATION SERVICE — SMS (Twilio) + Email (Nodemailer)
// ============================================================
const logger = require('../utils/logger');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ─── Format booking message ───────────────────────────────
const formatBookingMessage = (booking) => {
  const date = new Date(booking.slot.date).toLocaleDateString('en-IN');
  const time = booking.slot.startTime;
  const services = booking.items.map(i => i.serviceName).join(', ');
  return `Hi ${booking.client.name}! Your booking at ${booking.parlour.name} is CONFIRMED.\nDate: ${date} at ${time}\nServices: ${services}\nBooking ID: ${booking.bookingNumber}\nSee you soon! 💅`;
};

// ─── Send SMS via Twilio ──────────────────────────────────
const sendSMS = async (to, message) => {
  try {
    if (!process.env.TWILIO_ACCOUNT_SID || process.env.TWILIO_ACCOUNT_SID.startsWith('AC_DEMO')) {
      logger.info(`[SMS MOCK] To: ${to} | Message: ${message}`);
      return { sid: 'mock-sid', status: 'sent' };
    }

    const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    const msg = await twilio.messages.create({
      body: message,
      from: process.env.TWILIO_PHONE_NUMBER,
      to
    });
    logger.info(`SMS sent to ${to}: ${msg.sid}`);
    return msg;
  } catch (err) {
    logger.error(`SMS failed to ${to}:`, err.message);
    throw err;
  }
};

// ─── Send Email via Nodemailer ────────────────────────────
const sendEmail = async ({ to, subject, html }) => {
  try {
    if (!process.env.SMTP_USER || process.env.SMTP_USER.includes('your_email')) {
      logger.info(`[EMAIL MOCK] To: ${to} | Subject: ${subject}`);
      return { messageId: 'mock-id' };
    }

    const nodemailer = require('nodemailer');
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    });

    const info = await transporter.sendMail({
      from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
      to, subject, html
    });
    logger.info(`Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (err) {
    logger.error(`Email failed to ${to}:`, err.message);
    throw err;
  }
};

// ─── Log notification in DB ───────────────────────────────
const logNotification = async (bookingId, type, event, recipient, status, message) => {
  try {
    await prisma.notification.create({
      data: {
        bookingId, type, event, recipient, status, message,
        sentAt: status === 'SENT' ? new Date() : null
      }
    });
  } catch (err) {
    logger.error('Failed to log notification:', err.message);
  }
};

// ─── Send Booking Confirmation ────────────────────────────
exports.sendBookingConfirmation = async (booking) => {
  const message = formatBookingMessage(booking);
  const phone = booking.client.phone;
  const email = booking.client.email;

  // SMS
  try {
    await sendSMS(phone, message);
    await logNotification(booking.id, 'SMS', 'BOOKING_CONFIRMED', phone, 'SENT', message);
  } catch (err) {
    await logNotification(booking.id, 'SMS', 'BOOKING_CONFIRMED', phone, 'FAILED', err.message);
  }

  // Email
  if (email) {
    try {
      const html = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#1a1a2e;color:#fff;padding:24px;text-align:center;">
            <h1 style="margin:0;font-size:24px;">💈 ${booking.parlour.name}</h1>
            <p style="margin:8px 0 0;opacity:0.8;">Booking Confirmed!</p>
          </div>
          <div style="padding:24px;background:#f9f9f9;">
            <h2 style="color:#1a1a2e;">Hi ${booking.client.name}! 👋</h2>
            <p>Your appointment is confirmed. Here are the details:</p>
            <table style="width:100%;border-collapse:collapse;">
              <tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold;">Booking ID</td><td style="padding:8px;border-bottom:1px solid #eee;">${booking.bookingNumber}</td></tr>
              <tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold;">Date</td><td style="padding:8px;border-bottom:1px solid #eee;">${new Date(booking.slot.date).toLocaleDateString('en-IN')}</td></tr>
              <tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold;">Time</td><td style="padding:8px;border-bottom:1px solid #eee;">${booking.slot.startTime}</td></tr>
              <tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold;">Services</td><td style="padding:8px;border-bottom:1px solid #eee;">${booking.items.map(i => i.serviceName).join(', ')}</td></tr>
              <tr><td style="padding:8px;border-bottom:1px solid #eee;font-weight:bold;">Amount Paid</td><td style="padding:8px;border-bottom:1px solid #eee;">₹${booking.amountPaid}</td></tr>
              <tr><td style="padding:8px;font-weight:bold;">Balance Due</td><td style="padding:8px;">₹${booking.balanceDue}</td></tr>
            </table>
            <p style="margin-top:24px;color:#666;">See you soon! ✨</p>
          </div>
        </div>`;
      await sendEmail({ to: email, subject: `Booking Confirmed — ${booking.parlour.name}`, html });
      await logNotification(booking.id, 'EMAIL', 'BOOKING_CONFIRMED', email, 'SENT', 'Confirmation email sent');
    } catch (err) {
      await logNotification(booking.id, 'EMAIL', 'BOOKING_CONFIRMED', email, 'FAILED', err.message);
    }
  }
};

// ─── Send Cancellation ────────────────────────────────────
exports.sendCancellationNotification = async (booking) => {
  const message = `Hi ${booking.client.name}, your booking #${booking.bookingNumber} at ${booking.parlour?.name || 'Rush Parlour'} has been cancelled. We hope to see you again!`;
  try {
    await sendSMS(booking.client.phone, message);
  } catch (err) {
    logger.error('Cancellation SMS failed:', err.message);
  }
};
