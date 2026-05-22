const express = require('express');
const router = express.Router();
const { getParlour } = require('../controllers/admin.controller');

// Public: get parlour info by slug
router.get('/:slug', getParlour);

module.exports = router;
