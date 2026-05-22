const express = require('express');
const router = express.Router();
const { getInvoice, getInvoiceByBooking, generateInvoicePdf, getParloirInvoices } = require('../controllers/invoice.controller');
const { requireAdmin, requireAuth } = require('../middleware/auth');

router.get('/', requireAdmin, getParloirInvoices);
router.get('/booking/:bookingId', requireAuth, getInvoiceByBooking);
router.get('/:id', requireAuth, getInvoice);
router.post('/:id/pdf', requireAdmin, generateInvoicePdf);

module.exports = router;
