const express = require('express');
const router = express.Router();
const { sendOtp, verifyOtp, adminLogin, getMe, refreshToken } = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');

router.post('/send-otp', [body('phone').notEmpty().withMessage('Phone required')], validate, sendOtp);
router.post('/verify-otp', [body('phone').notEmpty(), body('otp').notEmpty()], validate, verifyOtp);
router.post('/admin/login', [body('email').isEmail(), body('password').notEmpty()], validate, adminLogin);
router.get('/me', requireAuth, getMe);
router.post('/refresh', refreshToken);

module.exports = router;
