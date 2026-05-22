// ============================================================
// STAFF CONTROLLER — Staff management
// ============================================================
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.getStaff = async (req, res, next) => {
  try {
    const { parlourId, slug } = req.query;
    let effectiveParlourId = parlourId;
    if (!effectiveParlourId && slug) {
      const p = await prisma.parlour.findUnique({ where: { slug }, select: { id: true } });
      if (p) effectiveParlourId = p.id;
    }
    const staff = await prisma.staff.findMany({
      where: { isActive: true, ...(effectiveParlourId && { parlourId: effectiveParlourId }) },
      include: { services: { include: { service: { select: { id: true, name: true, category: true } } } } },
      orderBy: { name: 'asc' }
    });
    res.json({ success: true, staff });
  } catch (err) { next(err); }
};

exports.getStaffById = async (req, res, next) => {
  try {
    const staff = await prisma.staff.findUnique({ where: { id: req.params.id }, include: { services: { include: { service: true } }, bookings: { take: 10, orderBy: { createdAt: 'desc' }, include: { client: { select: { name: true } }, slot: true } } } });
    if (!staff) return res.status(404).json({ success: false, message: 'Staff not found' });
    res.json({ success: true, staff });
  } catch (err) { next(err); }
};

exports.createStaff = async (req, res, next) => {
  try {
    const { serviceIds, ...staffData } = req.body;
    const staff = await prisma.staff.create({
      data: { ...staffData, parlourId: req.admin.parlourId || staffData.parlourId, ...(serviceIds && { services: { create: serviceIds.map(sid => ({ serviceId: sid })) } }) },
      include: { services: { include: { service: true } } }
    });
    res.status(201).json({ success: true, message: 'Staff created', staff });
  } catch (err) { next(err); }
};

exports.updateStaff = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { serviceIds, ...staffData } = req.body;
    const staff = await prisma.staff.update({
      where: { id },
      data: { ...staffData, ...(serviceIds && { services: { deleteMany: {}, create: serviceIds.map(sid => ({ serviceId: sid })) } }) },
      include: { services: { include: { service: true } } }
    });
    res.json({ success: true, message: 'Staff updated', staff });
  } catch (err) { next(err); }
};

exports.deleteStaff = async (req, res, next) => {
  try {
    await prisma.staff.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ success: true, message: 'Staff deactivated' });
  } catch (err) { next(err); }
};
