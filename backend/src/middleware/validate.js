// ============================================================
// VALIDATE MIDDLEWARE — Input validation helpers
// ============================================================
const { validationResult } = require('express-validator');

// ─── Run validators and return errors ────────────────────
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
    });
  }
  next();
};
