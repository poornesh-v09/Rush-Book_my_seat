const express = require('express');
const router = express.Router();
const { getAvailableSlots, createBooking, getBooking, getMyBookings, cancelBooking, getAllBookings, updateBookingStatus } = require('../controllers/booking.controller');
const { requireAuth, requireAdmin } = require('../middleware/auth');

router.get('/slots', getAvailableSlots);
router.post('/', requireAuth, createBooking);
router.get('/my', requireAuth, getMyBookings);
router.get('/:id', requireAuth, getBooking);
router.post('/:id/cancel', requireAuth, cancelBooking);
router.get('/', requireAdmin, getAllBookings);
router.patch('/:id/status', requireAdmin, updateBookingStatus);

module.exports = router;
