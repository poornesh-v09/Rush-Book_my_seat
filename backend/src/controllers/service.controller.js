// ============================================================
// SERVICE CONTROLLER — Service catalog CRUD
// ============================================================
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.getServices = async (req, res, next) => {
  try {
    const { parlourId, category, slug } = req.query;
    let effectiveParlourId = parlourId;
    if (!effectiveParlourId && slug) {
      const parlour = await prisma.parlour.findUnique({ where: { slug }, select: { id: true } });
      if (parlour) effectiveParlourId = parlour.id;
    }
    const where = { isActive: true, ...(effectiveParlourId && { parlourId: effectiveParlourId }), ...(category && { category }) };
    const services = await prisma.service.findMany({ where, orderBy: [{ category: 'asc' }, { name: 'asc' }] });
    res.json({ success: true, services });
  } catch (err) { next(err); }
};

exports.getServiceById = async (req, res, next) => {
  try {
    const service = await prisma.service.findUnique({ where: { id: req.params.id }, include: { staffServices: { include: { staff: { select: { id: true, name: true, role: true } } } } } });
    if (!service) return res.status(404).json({ success: false, message: 'Service not found' });
    res.json({ success: true, service });
  } catch (err) { next(err); }
};

exports.createService = async (req, res, next) => {
  try {
    const service = await prisma.service.create({ data: { ...req.body, parlourId: req.admin.parlourId || req.body.parlourId } });
    res.status(201).json({ success: true, message: 'Service created', service });
  } catch (err) { next(err); }
};

exports.updateService = async (req, res, next) => {
  try {
    const { id } = req.params;
    const service = await prisma.service.update({ where: { id }, data: req.body });
    res.json({ success: true, message: 'Service updated', service });
  } catch (err) { next(err); }
};

exports.deleteService = async (req, res, next) => {
  try {
    await prisma.service.update({ where: { id: req.params.id }, data: { isActive: false } });
    res.json({ success: true, message: 'Service deactivated' });
  } catch (err) { next(err); }
};
