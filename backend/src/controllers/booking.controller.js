// ============================================================
// BOOKING CONTROLLER — Core booking business logic
// ============================================================
const { PrismaClient } = require('@prisma/client');
const { generateBookingNumber } = require('../utils/booking.utils');
const { createRazorpayOrder } = require('../services/razorpay.service');
const { sendBookingConfirmation } = require('../services/notification.service');
const logger = require('../utils/logger');
const prisma = new PrismaClient();

exports.getAvailableSlots = async (req, res, next) => {
  try {
    const { parlourId, date, staffId } = req.query;
    if (!parlourId || !date) return res.status(400).json({ success: false, message: 'parlourId and date are required' });
    const slots = await prisma.slot.findMany({
      where: { parlourId, date: new Date(date), status: 'AVAILABLE', ...(staffId && { staffId }), OR: [{ lockedUntil: null }, { lockedUntil: { lt: new Date() } }] },
      include: { staff: { select: { id: true, name: true, role: true, avatarUrl: true } } },
      orderBy: { startTime: 'asc' }
    });
    res.json({ success: true, slots });
  } catch (err) { next(err); }
};

exports.createBooking = async (req, res, next) => {
  try {
    const { parlourId, slotId, serviceIds, staffId, paymentMode, notes } = req.body;
    const clientId = req.user.id;
    const booking = await prisma.$transaction(async (tx) => {
      const slot = await tx.slot.findUnique({ where: { id: slotId }, include: { parlour: true } });
      if (!slot) throw new Error('Slot not found');
      if (slot.parlourId !== parlourId) throw new Error('Slot does not belong to this parlour');
      if (slot.status === 'BOOKED') throw new Error('This slot is already booked');
      if (slot.status === 'BLOCKED') throw new Error('This slot is blocked');
      if (slot.status === 'LOCKED' && slot.lockedUntil > new Date()) throw new Error('Slot is temporarily held. Try in a few minutes.');
      const services = await tx.service.findMany({ where: { id: { in: serviceIds }, parlourId, isActive: true } });
      if (services.length !== serviceIds.length) throw new Error('One or more services are not available');
      const subtotal = services.reduce((sum, s) => sum + parseFloat(s.price), 0);
      const gstAmount = services.reduce((sum, s) => sum + (parseFloat(s.price) * parseFloat(s.gstPercent) / 100), 0);
      const totalAmount = subtotal + gstAmount;
      let amountToPay = totalAmount;
      if (paymentMode === 'ADVANCE') amountToPay = (totalAmount * slot.parlour.advancePercent) / 100;
      else if (paymentMode === 'TOKEN') amountToPay = slot.parlour.tokenAmount;
      else if (paymentMode === 'AT_STORE') amountToPay = 0;
      const parlour = await tx.parlour.findUnique({ where: { id: parlourId } });
      await tx.slot.update({ where: { id: slotId }, data: { status: 'LOCKED', lockedUntil: new Date(Date.now() + parlour.slotLockMinutes * 60000) } });
      const newBooking = await tx.booking.create({
        data: {
          bookingNumber: generateBookingNumber(), parlourId, clientId,
          staffId: staffId || slot.staffId || null, slotId,
          status: paymentMode === 'AT_STORE' ? 'CONFIRMED' : 'PENDING',
          notes, subtotal, gstAmount, totalAmount, amountPaid: 0, balanceDue: totalAmount,
          paymentMode, paymentStatus: 'UNPAID',
          items: { create: services.map(s => ({ serviceId: s.id, serviceName: s.name, price: s.price, gstPercent: s.gstPercent, gstAmount: parseFloat(s.price) * parseFloat(s.gstPercent) / 100, total: parseFloat(s.price) * (1 + parseFloat(s.gstPercent) / 100) })) }
        },
        include: { items: true, slot: true, staff: { select: { name: true } } }
      });
      return { booking: newBooking, amountToPay, parlour };
    });
    if (paymentMode === 'AT_STORE') {
      await prisma.slot.update({ where: { id: slotId }, data: { status: 'BOOKED', lockedUntil: null } });
      return res.status(201).json({ success: true, message: 'Booking confirmed. Pay at the parlour.', booking: booking.booking, requiresPayment: false });
    }
    const razorpayOrder = await createRazorpayOrder({ amount: Math.round(booking.amountToPay * 100), currency: 'INR', receipt: booking.booking.bookingNumber, notes: { bookingId: booking.booking.id, parlourId, clientId } }, booking.parlour);
    await prisma.payment.create({ data: { bookingId: booking.booking.id, razorpayOrderId: razorpayOrder.id, amount: booking.amountToPay, status: 'INITIATED' } });
    await prisma.booking.update({ where: { id: booking.booking.id }, data: { status: 'PAYMENT_INITIATED' } });
    res.status(201).json({ success: true, message: 'Booking created. Complete payment to confirm.', booking: booking.booking, requiresPayment: true, payment: { orderId: razorpayOrder.id, amount: Math.round(booking.amountToPay * 100), currency: 'INR', keyId: booking.parlour.razorpayKeyId || process.env.RAZORPAY_KEY_ID } });
  } catch (err) {
    if (req.body.slotId) await prisma.slot.updateMany({ where: { id: req.body.slotId, status: 'LOCKED' }, data: { status: 'AVAILABLE', lockedUntil: null } }).catch(() => {});
    next(err);
  }
};

exports.getBooking = async (req, res, next) => {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: req.params.id }, include: { parlour: { select: { name: true, address: true, phone: true, logoUrl: true } }, client: { select: { name: true, phone: true, email: true } }, staff: { select: { name: true, role: true } }, slot: true, items: { include: { service: { select: { name: true, category: true } } } }, payments: { orderBy: { createdAt: 'desc' } }, invoice: true } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (req.user && booking.clientId !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied' });
    res.json({ success: true, booking });
  } catch (err) { next(err); }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const where = { clientId: req.user.id, ...(status && { status }) };
    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({ where, include: { parlour: { select: { name: true, address: true, logoUrl: true } }, slot: true, items: { select: { serviceName: true, total: true } }, invoice: { select: { invoiceNumber: true, pdfUrl: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: parseInt(limit) }),
      prisma.booking.count({ where })
    ]);
    res.json({ success: true, bookings, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const booking = await prisma.booking.findUnique({ where: { id }, include: { payments: true, slot: true } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    if (booking.clientId !== req.user.id) return res.status(403).json({ success: false, message: 'Access denied' });
    if (!['PENDING', 'PAYMENT_INITIATED', 'CONFIRMED'].includes(booking.status)) return res.status(400).json({ success: false, message: `Cannot cancel booking with status: ${booking.status}` });
    await prisma.$transaction([
      prisma.booking.update({ where: { id }, data: { status: 'CANCELLED', notes: reason ? `${booking.notes || ''} | Cancel reason: ${reason}` : booking.notes } }),
      prisma.slot.update({ where: { id: booking.slotId }, data: { status: 'AVAILABLE', lockedUntil: null } })
    ]);
    res.json({ success: true, message: 'Booking cancelled successfully' });
  } catch (err) { next(err); }
};

exports.getAllBookings = async (req, res, next) => {
  try {
    const { parlourId, status, date, staffId, page = 1, limit = 20 } = req.query;
    const effectiveParlourId = req.admin.role === 'SUPER_ADMIN' ? parlourId : req.admin.parlourId;
    const where = { ...(effectiveParlourId && { parlourId: effectiveParlourId }), ...(status && { status }), ...(staffId && { staffId }), ...(date && { slot: { date: new Date(date) } }) };
    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({ where, include: { client: { select: { name: true, phone: true } }, staff: { select: { name: true } }, slot: true, items: { select: { serviceName: true, total: true } }, payments: { select: { status: true, amount: true, method: true } } }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * limit, take: parseInt(limit) }),
      prisma.booking.count({ where })
    ]);
    res.json({ success: true, bookings, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};

exports.updateBookingStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, collectBalance } = req.body;
    const validTransitions = { CONFIRMED: ['IN_SERVICE', 'NO_SHOW', 'CANCELLED'], IN_SERVICE: ['COMPLETED'], COMPLETED: [] };
    const booking = await prisma.booking.findUnique({ where: { id }, include: { slot: true } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking not found' });
    const allowed = validTransitions[booking.status] || [];
    if (!allowed.includes(status)) return res.status(400).json({ success: false, message: `Cannot transition from ${booking.status} to ${status}` });
    const updateData = { status };
    if (status === 'COMPLETED') {
      updateData.completedAt = new Date();
      if (collectBalance && booking.balanceDue > 0) {
        updateData.amountPaid = parseFloat(booking.totalAmount);
        updateData.balanceDue = 0;
        updateData.paymentStatus = 'FULLY_PAID';
        await prisma.payment.create({ data: { bookingId: id, amount: booking.balanceDue, status: 'SUCCESS', method: 'cash', gateway: 'CASH' } });
      }
      await generateInvoice(id);
    }
    if (status === 'IN_SERVICE') await prisma.slot.update({ where: { id: booking.slotId }, data: { status: 'BOOKED' } });
    if (['COMPLETED', 'NO_SHOW'].includes(status)) await prisma.slot.update({ where: { id: booking.slotId }, data: { status: 'COMPLETED' } });
    const updated = await prisma.booking.update({ where: { id }, data: updateData, include: { client: true, items: true } });
    res.json({ success: true, message: `Booking ${status.toLowerCase()}`, booking: updated });
  } catch (err) { next(err); }
};

async function generateInvoice(bookingId) {
  const booking = await prisma.booking.findUnique({ where: { id: bookingId }, include: { parlour: true, client: true, items: true } });
  const halfGst = parseFloat(booking.gstAmount) / 2;
  await prisma.invoice.upsert({
    where: { bookingId },
    create: { invoiceNumber: `INV-${booking.bookingNumber}`, bookingId, parlourId: booking.parlourId, clientName: booking.client.name, clientPhone: booking.client.phone, clientEmail: booking.client.email, subtotal: booking.subtotal, cgst: halfGst, sgst: halfGst, totalAmount: booking.totalAmount, amountPaid: booking.amountPaid, balanceDue: booking.balanceDue },
    update: { amountPaid: booking.amountPaid, balanceDue: booking.balanceDue }
  });
}
