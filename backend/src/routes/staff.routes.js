const express = require('express');
const router = express.Router();
const { getStaff, getStaffById, createStaff, updateStaff, deleteStaff } = require('../controllers/staff.controller');
const { requireAdmin } = require('../middleware/auth');

router.get('/', getStaff);
router.get('/:id', getStaffById);
router.post('/', requireAdmin, createStaff);
router.put('/:id', requireAdmin, updateStaff);
router.delete('/:id', requireAdmin, deleteStaff);

module.exports = router;
