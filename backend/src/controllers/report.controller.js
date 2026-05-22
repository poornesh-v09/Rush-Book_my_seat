// ============================================================
// REPORT CONTROLLER — Revenue analytics & reports
// ============================================================
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

exports.getDashboardStats = async (req, res, next) => {
  try {
    const parlourId = req.admin.role === 'SUPER_ADMIN' ? req.query.parlourId : req.admin.parlourId;
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    const where = parlourId ? { parlourId } : {};

    const [totalBookings, todayBookings, monthBookings, confirmedToday, revenue, pendingBookings, completedBookings] = await Promise.all([
      prisma.booking.count({ where }),
      prisma.booking.count({ where: { ...where, createdAt: { gte: today, lte: todayEnd } } }),
      prisma.booking.count({ where: { ...where, createdAt: { gte: monthStart } } }),
      prisma.booking.count({ where: { ...where, status: 'CONFIRMED', slot: { date: { gte: today, lte: todayEnd } } } }),
      prisma.booking.aggregate({ where: { ...where, paymentStatus: { in: ['FULLY_PAID', 'ADVANCE_PAID'] } }, _sum: { amountPaid: true } }),
      prisma.booking.count({ where: { ...where, status: 'PENDING' } }),
      prisma.booking.count({ where: { ...where, status: 'COMPLETED' } })
    ]);

    const monthRevenue = await prisma.booking.aggregate({
      where: { ...where, completedAt: { gte: monthStart }, paymentStatus: 'FULLY_PAID' },
      _sum: { totalAmount: true }
    });

    res.json({
      success: true,
      stats: {
        totalBookings, todayBookings, monthBookings, confirmedToday,
        totalRevenue: parseFloat(revenue._sum.amountPaid || 0),
        monthRevenue: parseFloat(monthRevenue._sum.totalAmount || 0),
        pendingBookings, completedBookings
      }
    });
  } catch (err) { next(err); }
};

exports.getRevenueReport = async (req, res, next) => {
  try {
    const { period = 'week', parlourId } = req.query;
    const effectiveParlourId = req.admin.role === 'SUPER_ADMIN' ? parlourId : req.admin.parlourId;

    let startDate = new Date();
    if (period === 'week') startDate.setDate(startDate.getDate() - 7);
    else if (period === 'month') startDate.setMonth(startDate.getMonth() - 1);
    else if (period === 'year') startDate.setFullYear(startDate.getFullYear() - 1);

    const bookings = await prisma.booking.findMany({
      where: { ...(effectiveParlourId && { parlourId: effectiveParlourId }), createdAt: { gte: startDate }, status: { in: ['CONFIRMED', 'IN_SERVICE', 'COMPLETED'] } },
      select: { createdAt: true, totalAmount: true, amountPaid: true, paymentMode: true, paymentStatus: true },
      orderBy: { createdAt: 'asc' }
    });

    // Group by date
    const grouped = bookings.reduce((acc, b) => {
      const date = b.createdAt.toISOString().split('T')[0];
      if (!acc[date]) acc[date] = { date, bookings: 0, revenue: 0, collected: 0 };
      acc[date].bookings++;
      acc[date].revenue += parseFloat(b.totalAmount);
      acc[date].collected += parseFloat(b.amountPaid);
      return acc;
    }, {});

    res.json({ success: true, report: Object.values(grouped), period });
  } catch (err) { next(err); }
};

exports.getStaffReport = async (req, res, next) => {
  try {
    const parlourId = req.admin.role === 'SUPER_ADMIN' ? req.query.parlourId : req.admin.parlourId;
    const { startDate, endDate } = req.query;

    const staff = await prisma.staff.findMany({
      where: { isActive: true, ...(parlourId && { parlourId }) },
      include: {
        bookings: {
          where: { status: { in: ['CONFIRMED', 'IN_SERVICE', 'COMPLETED'] }, ...(startDate && endDate && { createdAt: { gte: new Date(startDate), lte: new Date(endDate) } }) },
          select: { totalAmount: true, amountPaid: true, status: true }
        }
      }
    });

    const report = staff.map(s => ({
      id: s.id, name: s.name, role: s.role,
      totalBookings: s.bookings.length,
      totalRevenue: s.bookings.reduce((sum, b) => sum + parseFloat(b.amountPaid), 0),
      completedBookings: s.bookings.filter(b => b.status === 'COMPLETED').length
    }));

    res.json({ success: true, report });
  } catch (err) { next(err); }
};

exports.getBookingReport = async (req, res, next) => {
  try {
    const parlourId = req.admin.role === 'SUPER_ADMIN' ? req.query.parlourId : req.admin.parlourId;
    const { startDate, endDate } = req.query;

    const bookings = await prisma.booking.groupBy({
      by: ['status'],
      where: { ...(parlourId && { parlourId }), ...(startDate && endDate && { createdAt: { gte: new Date(startDate), lte: new Date(endDate) } }) },
      _count: true
    });

    const paymentModes = await prisma.booking.groupBy({
      by: ['paymentMode'],
      where: { ...(parlourId && { parlourId }), ...(startDate && endDate && { createdAt: { gte: new Date(startDate), lte: new Date(endDate) } }) },
      _count: true,
      _sum: { totalAmount: true }
    });

    res.json({ success: true, byStatus: bookings, byPaymentMode: paymentModes });
  } catch (err) { next(err); }
};
