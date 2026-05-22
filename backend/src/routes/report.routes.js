const express = require('express');
const router = express.Router();
const { getDashboardStats, getRevenueReport, getStaffReport, getBookingReport } = require('../controllers/report.controller');
const { requireAdmin } = require('../middleware/auth');

router.get('/dashboard', requireAdmin, getDashboardStats);
router.get('/revenue', requireAdmin, getRevenueReport);
router.get('/staff', requireAdmin, getStaffReport);
router.get('/bookings', requireAdmin, getBookingReport);

module.exports = router;
