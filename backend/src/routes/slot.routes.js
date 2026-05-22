const express = require('express');
const router = express.Router();
const { getSlots, generateSlots, blockSlot, unblockSlot } = require('../controllers/slot.controller');
const { requireAdmin } = require('../middleware/auth');

router.get('/', getSlots);
router.post('/generate', requireAdmin, generateSlots);
router.patch('/:id/block', requireAdmin, blockSlot);
router.patch('/:id/unblock', requireAdmin, unblockSlot);

module.exports = router;
