// ============================================================
// AUTH CONTROLLER — OTP Login + Admin Login + JWT
// ============================================================
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const { generateOtp, generateToken, generateRefreshToken, getOtpExpiry, verifyRefreshToken } = require('../utils/auth.utils');
const { sendBookingConfirmation } = require('../services/notification.service');
const logger = require('../utils/logger');

const prisma = new PrismaClient();

// ─── Send OTP ─────────────────────────────────────────────
exports.sendOtp = async (req, res, next) => {
  try {
    const { phone, name, email } = req.body;

    if (!phone || !/^\+?[1-9]\d{9,14}$/.test(phone.replace(/\s/g, ''))) {
      return res.status(400).json({ success: false, message: 'Valid phone number required' });
    }

    // Find or create client
    let client = await prisma.client.findUnique({ where: { phone } });
    if (!client) {
      client = await prisma.client.create({
        data: { phone, name: name || 'New Client', email: email || null }
      });
    }

    // Invalidate old OTPs
    await prisma.otpLog.updateMany({
      where: { phone, isUsed: false },
      data: { isUsed: true }
    });

    const otp = generateOtp();
    const expiresAt = getOtpExpiry();

    await prisma.otpLog.create({
      data: { clientId: client.id, phone, otp, expiresAt }
    });

    // In dev mode, return OTP in response
    if (process.env.NODE_ENV === 'development') {
      logger.info(`[DEV] OTP for ${phone}: ${otp}`);
      return res.json({
        success: true,
        message: 'OTP sent successfully',
        ...(process.env.NODE_ENV === 'development' && { devOtp: otp }),
        clientId: client.id,
        isNewClient: !client.isVerified
      });
    }

    // Production: send via Twilio
    try {
      const twilio = require('twilio')(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      await twilio.messages.create({
        body: `Your Rush Parlour OTP is: ${otp}. Valid for 10 minutes. Do not share.`,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: phone
      });
    } catch (smsErr) {
      logger.error('SMS send failed:', smsErr.message);
    }

    res.json({ success: true, message: 'OTP sent to your phone number', clientId: client.id });
  } catch (err) { next(err); }
};

// ─── Verify OTP ───────────────────────────────────────────
exports.verifyOtp = async (req, res, next) => {
  try {
    const { phone, otp, name, email } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ success: false, message: 'Phone and OTP are required' });
    }

    let otpRecord = null;
    const isDevBypass = process.env.NODE_ENV === 'development' && otp === '123456';

    if (!isDevBypass) {
      otpRecord = await prisma.otpLog.findFirst({
        where: { phone, otp, isUsed: false, expiresAt: { gt: new Date() } },
        orderBy: { createdAt: 'desc' }
      });

      if (!otpRecord) {
        return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
      }

      // Mark OTP as used
      await prisma.otpLog.update({ where: { id: otpRecord.id }, data: { isUsed: true } });
    }

    // Update client
    const client = await prisma.client.update({
      where: { phone },
      data: {
        isVerified: true,
        ...(name && { name }),
        ...(email && { email })
      }
    });

    const token = generateToken({ id: client.id, phone: client.phone });
    const refreshToken = generateRefreshToken({ id: client.id });

    res.json({
      success: true,
      message: 'Login successful',
      token,
      refreshToken,
      client: {
        id: client.id,
        name: client.name,
        phone: client.phone,
        email: client.email,
        loyaltyPoints: client.loyaltyPoints
      }
    });
  } catch (err) { next(err); }
};

// ─── Admin Login ──────────────────────────────────────────
exports.adminLogin = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password required' });
    }

    const admin = await prisma.adminUser.findUnique({
      where: { email },
      include: { parlour: { select: { id: true, name: true, slug: true } } }
    });

    if (!admin || !admin.isActive) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, admin.passwordHash);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    await prisma.adminUser.update({ where: { id: admin.id }, data: { lastLogin: new Date() } });

    const token = generateToken({ id: admin.id, isAdmin: true, role: admin.role, parlourId: admin.parlourId }, '1d');

    res.json({
      success: true,
      message: 'Admin login successful',
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        parlour: admin.parlour
      }
    });
  } catch (err) { next(err); }
};

// ─── Get Current Client ───────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const client = await prisma.client.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, phone: true, email: true, gender: true, loyaltyPoints: true, createdAt: true }
    });
    res.json({ success: true, client });
  } catch (err) { next(err); }
};

// ─── Refresh Token ────────────────────────────────────────
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ success: false, message: 'Refresh token required' });

    const decoded = verifyRefreshToken(refreshToken);
    const client = await prisma.client.findUnique({ where: { id: decoded.id } });
    if (!client) return res.status(401).json({ success: false, message: 'Client not found' });

    const newToken = generateToken({ id: client.id, phone: client.phone });
    res.json({ success: true, token: newToken });
  } catch (err) { next(err); }
};
