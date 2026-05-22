// ============================================================
// AUTH MIDDLEWARE — JWT verification for clients & admins
// ============================================================
const { verifyToken } = require('../utils/auth.utils');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ─── Client Auth (JWT) ────────────────────────────────────
exports.requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided. Please login.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    const client = await prisma.client.findUnique({ where: { id: decoded.id } });
    if (!client) {
      return res.status(401).json({ success: false, message: 'Client not found.' });
    }

    req.user = client;
    next();
  } catch (err) {
    next(err);
  }
};

// ─── Admin Auth (JWT) ─────────────────────────────────────
exports.requireAdmin = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No admin token provided.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    if (!decoded.isAdmin) {
      return res.status(403).json({ success: false, message: 'Admin access required.' });
    }

    const admin = await prisma.adminUser.findUnique({ where: { id: decoded.id } });
    if (!admin || !admin.isActive) {
      return res.status(401).json({ success: false, message: 'Admin account not found or inactive.' });
    }

    req.admin = admin;
    next();
  } catch (err) {
    next(err);
  }
};

// ─── Role Guard ───────────────────────────────────────────
exports.requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }
    if (!roles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required roles: ${roles.join(', ')}`
      });
    }
    next();
  };
};

// ─── Optional Auth ────────────────────────────────────────
exports.optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      const client = await prisma.client.findUnique({ where: { id: decoded.id } });
      if (client) req.user = client;
    }
    next();
  } catch (err) {
    next(); // Ignore auth errors for optional
  }
};
