// ─── Generate Unique Booking Number ──────────────────────
// Format: RP-YYYY-XXXXX (e.g. RP-2025-00123)
exports.generateBookingNumber = () => {
  const year = new Date().getFullYear();
  const random = Math.floor(10000 + Math.random() * 90000);
  return `RP-${year}-${random}`;
};

// ─── Generate Invoice Number ──────────────────────────────
exports.generateInvoiceNumber = (bookingNumber) => {
  return `INV-${bookingNumber}`;
};

// ─── Calculate total duration ─────────────────────────────
exports.calcTotalDuration = (services) => {
  return services.reduce((sum, s) => sum + s.durationMins, 0);
};

// ─── Format currency ──────────────────────────────────────
exports.formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2
  }).format(amount);
};
