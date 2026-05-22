// ============================================================
// ADMIN CONTROLLER — Parlour & admin user management
// ============================================================
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const prisma = new PrismaClient();

exports.getParlours = async (req, res, next) => {
  try {
    const parlours = await prisma.parlour.findMany({ orderBy: { name: 'asc' } });
    res.json({ success: true, parlours });
  } catch (err) { next(err); }
};

exports.getParlour = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const parlour = await prisma.parlour.findUnique({ where: { slug }, include: { services: { where: { isActive: true } }, staff: { where: { isActive: true } } } });
    if (!parlour) return res.status(404).json({ success: false, message: 'Parlour not found' });
    res.json({ success: true, parlour });
  } catch (err) { next(err); }
};

exports.updateParlour = async (req, res, next) => {
  try {
    const { id } = req.params;
    const parlour = await prisma.parlour.update({ where: { id }, data: req.body });
    res.json({ success: true, message: 'Parlour updated', parlour });
  } catch (err) { next(err); }
};

exports.getAdminUsers = async (req, res, next) => {
  try {
    const parlourId = req.admin.role === 'SUPER_ADMIN' ? req.query.parlourId : req.admin.parlourId;
    const users = await prisma.adminUser.findMany({ where: { ...(parlourId && { parlourId }) }, select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, lastLogin: true, createdAt: true, parlour: { select: { name: true } } } });
    res.json({ success: true, users });
  } catch (err) { next(err); }
};

exports.createAdminUser = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, parlourId } = req.body;
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.adminUser.create({ data: { name, email, phone, passwordHash, role, parlourId: parlourId || req.admin.parlourId } });
    res.status(201).json({ success: true, message: 'Admin user created', user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) { next(err); }
};

exports.updateAdminUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { password, ...rest } = req.body;
    const updateData = { ...rest };
    if (password) updateData.passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.adminUser.update({ where: { id }, data: updateData });
    res.json({ success: true, message: 'User updated', user: { id: user.id, name: user.name, email: user.email, role: user.role, isActive: user.isActive } });
  } catch (err) { next(err); }
};

exports.getClients = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const where = { ...(search && { OR: [{ name: { contains: search, mode: 'insensitive' } }, { phone: { contains: search } }] }) };
    const [clients, total] = await Promise.all([
      prisma.client.findMany({ where, select: { id: true, name: true, phone: true, email: true, isVerified: true, loyaltyPoints: true, createdAt: true, _count: { select: { bookings: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: parseInt(limit) }),
      prisma.client.count({ where })
    ]);
    res.json({ success: true, clients, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};
