const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// ─── Generate OTP ─────────────────────────────────────────
exports.generateOtp = (length = 6) => {
  return Math.floor(100000 + Math.random() * 900000).toString().substring(0, length);
};

// ─── Generate JWT Token ───────────────────────────────────
exports.generateToken = (payload, expiresIn = process.env.JWT_EXPIRES_IN || '7d') => {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn });
};

// ─── Generate Refresh Token ───────────────────────────────
exports.generateRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d'
  });
};

// ─── Verify JWT Token ─────────────────────────────────────
exports.verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

// ─── Verify Refresh Token ─────────────────────────────────
exports.verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

// ─── OTP Expiry ───────────────────────────────────────────
exports.getOtpExpiry = (minutes = parseInt(process.env.OTP_EXPIRES_MINUTES) || 10) => {
  return new Date(Date.now() + minutes * 60 * 1000);
};

// ─── Hash for secure comparison ──────────────────────────
exports.hashData = (data) => {
  return crypto.createHash('sha256').update(data).digest('hex');
};
