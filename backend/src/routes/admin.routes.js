const express = require('express');
const router = express.Router();
const { getParlours, getParlour, updateParlour, getAdminUsers, createAdminUser, updateAdminUser, getClients } = require('../controllers/admin.controller');
const { requireAdmin, requireRole } = require('../middleware/auth');

router.get('/parlours', requireAdmin, requireRole('SUPER_ADMIN'), getParlours);
router.get('/parlours/:slug', getParlour);
router.put('/parlours/:id', requireAdmin, requireRole('SUPER_ADMIN', 'OWNER'), updateParlour);
router.get('/users', requireAdmin, requireRole('SUPER_ADMIN', 'OWNER'), getAdminUsers);
router.post('/users', requireAdmin, requireRole('SUPER_ADMIN', 'OWNER'), createAdminUser);
router.put('/users/:id', requireAdmin, requireRole('SUPER_ADMIN', 'OWNER'), updateAdminUser);
router.get('/clients', requireAdmin, getClients);

module.exports = router;
