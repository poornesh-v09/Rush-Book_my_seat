// ============================================================
// SLOT CONTROLLER — Slot management & generation
// ============================================================
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.getSlots = async (req, res, next) => {
  try {
    const { parlourId, date, staffId, status } = req.query;
    if (!parlourId || !date) return res.status(400).json({ success: false, message: 'parlourId and date required' });
    const slots = await prisma.slot.findMany({
      where: { parlourId, date: new Date(date), ...(staffId && { staffId }), ...(status && { status }) },
      include: { staff: { select: { id: true, name: true, role: true } }, booking: { select: { id: true, bookingNumber: true, status: true, client: { select: { name: true } } } } },
      orderBy: { startTime: 'asc' }
    });
    res.json({ success: true, slots });
  } catch (err) { next(err); }
};

exports.generateSlots = async (req, res, next) => {
  try {
    const { parlourId, staffId, date, startHour = 9, endHour = 19, intervalMins = 60 } = req.body;
    if (!parlourId || !date) return res.status(400).json({ success: false, message: 'parlourId and date required' });
    const slotDate = new Date(date);
    slotDate.setHours(0, 0, 0, 0);
    const slots = [];
    for (let h = startHour; h < endHour; h++) {
      const startTime = `${String(h).padStart(2, '0')}:00`;
      const endTime = `${String(h + Math.floor(intervalMins / 60)).padStart(2, '0')}:${String(intervalMins % 60).padStart(2, '0')}`;
      try {
        const slot = await prisma.slot.upsert({
          where: { parlourId_staffId_date_startTime: { parlourId, staffId: staffId || null, date: slotDate, startTime } },
          update: {},
          create: { parlourId, staffId: staffId || null, date: slotDate, startTime, endTime, status: 'AVAILABLE' }
        });
        slots.push(slot);
      } catch (e) { /* skip duplicates */ }
    }
    res.status(201).json({ success: true, message: `${slots.length} slots generated`, slots });
  } catch (err) { next(err); }
};

exports.blockSlot = async (req, res, next) => {
  try {
    const { id } = req.params;
    const slot = await prisma.slot.update({ where: { id }, data: { status: 'BLOCKED' } });
    res.json({ success: true, message: 'Slot blocked', slot });
  } catch (err) { next(err); }
};

exports.unblockSlot = async (req, res, next) => {
  try {
    const { id } = req.params;
    const slot = await prisma.slot.update({ where: { id }, data: { status: 'AVAILABLE', lockedUntil: null } });
    res.json({ success: true, message: 'Slot unblocked', slot });
  } catch (err) { next(err); }
};
