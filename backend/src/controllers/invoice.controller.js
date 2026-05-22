// ============================================================
// INVOICE CONTROLLER — GST Invoice generation (PDFKit)
// ============================================================
const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');
const logger = require('../utils/logger');
const prisma = new PrismaClient();

exports.getInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;
    const invoice = await prisma.invoice.findUnique({ where: { id }, include: { booking: { include: { items: true, payments: true, staff: { select: { name: true } }, slot: true } }, parlour: true } });
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, invoice });
  } catch (err) { next(err); }
};

exports.getInvoiceByBooking = async (req, res, next) => {
  try {
    const { bookingId } = req.params;
    const invoice = await prisma.invoice.findUnique({ where: { bookingId }, include: { booking: { include: { items: true, slot: true } }, parlour: true } });
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });
    res.json({ success: true, invoice });
  } catch (err) { next(err); }
};

exports.generateInvoicePdf = async (req, res, next) => {
  try {
    const { id } = req.params;
    const invoice = await prisma.invoice.findUnique({ where: { id }, include: { booking: { include: { items: true, slot: true, staff: { select: { name: true } } } }, parlour: true } });
    if (!invoice) return res.status(404).json({ success: false, message: 'Invoice not found' });

    const PDFDocument = require('pdfkit');
    const doc = new PDFDocument({ margin: 50 });
    const uploadDir = process.env.UPLOAD_DIR || './uploads';
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
    const filename = `invoice-${invoice.invoiceNumber}.pdf`;
    const filepath = path.join(uploadDir, filename);
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // Header
    doc.fontSize(20).font('Helvetica-Bold').text(invoice.parlour.name, { align: 'center' });
    doc.fontSize(10).font('Helvetica').text(invoice.parlour.address, { align: 'center' });
    doc.text(`Phone: ${invoice.parlour.phone} | Email: ${invoice.parlour.email}`, { align: 'center' });
    if (invoice.parlour.gstNumber) doc.text(`GST: ${invoice.parlour.gstNumber}`, { align: 'center' });
    doc.moveDown();
    doc.fontSize(16).font('Helvetica-Bold').text('TAX INVOICE', { align: 'center' });
    doc.moveDown(0.5);

    // Invoice Details
    doc.fontSize(10).font('Helvetica');
    doc.text(`Invoice No: ${invoice.invoiceNumber}`, 50);
    doc.text(`Date: ${new Date(invoice.issuedAt).toLocaleDateString('en-IN')}`, 50);
    doc.text(`Booking: ${invoice.booking.bookingNumber}`, 50);
    doc.moveDown();

    // Client Details
    doc.font('Helvetica-Bold').text('Bill To:', 50);
    doc.font('Helvetica').text(invoice.clientName);
    doc.text(invoice.clientPhone);
    if (invoice.clientEmail) doc.text(invoice.clientEmail);
    doc.moveDown();

    // Appointment
    doc.font('Helvetica-Bold').text('Appointment Details:', 50);
    doc.font('Helvetica').text(`Date: ${new Date(invoice.booking.slot.date).toLocaleDateString('en-IN')}`);
    doc.text(`Time: ${invoice.booking.slot.startTime} - ${invoice.booking.slot.endTime}`);
    if (invoice.booking.staff) doc.text(`Stylist: ${invoice.booking.staff.name}`);
    doc.moveDown();

    // Line Items Table
    doc.font('Helvetica-Bold').text('Services:', 50);
    doc.moveDown(0.3);
    const tableTop = doc.y;
    doc.rect(50, tableTop, 500, 20).fill('#1a1a2e');
    doc.fillColor('#ffffff').fontSize(9);
    doc.text('Service', 55, tableTop + 5);
    doc.text('Rate', 310, tableTop + 5);
    doc.text('GST%', 370, tableTop + 5);
    doc.text('GST Amt', 410, tableTop + 5);
    doc.text('Total', 460, tableTop + 5);
    doc.fillColor('#000000');

    let rowY = tableTop + 25;
    invoice.booking.items.forEach((item, i) => {
      if (i % 2 === 0) doc.rect(50, rowY - 3, 500, 18).fill('#f5f5f5');
      doc.fillColor('#000000').font('Helvetica').fontSize(9);
      doc.text(item.serviceName, 55, rowY);
      doc.text(`₹${parseFloat(item.price).toFixed(2)}`, 310, rowY);
      doc.text(`${item.gstPercent}%`, 370, rowY);
      doc.text(`₹${parseFloat(item.gstAmount).toFixed(2)}`, 410, rowY);
      doc.text(`₹${parseFloat(item.total).toFixed(2)}`, 460, rowY);
      rowY += 18;
    });

    // Totals
    rowY += 10;
    doc.moveTo(50, rowY).lineTo(550, rowY).stroke();
    rowY += 5;
    doc.font('Helvetica').fontSize(10);
    doc.text('Subtotal:', 350, rowY); doc.text(`₹${parseFloat(invoice.subtotal).toFixed(2)}`, 460, rowY); rowY += 16;
    doc.text('CGST:', 350, rowY); doc.text(`₹${parseFloat(invoice.cgst).toFixed(2)}`, 460, rowY); rowY += 16;
    doc.text('SGST:', 350, rowY); doc.text(`₹${parseFloat(invoice.sgst).toFixed(2)}`, 460, rowY); rowY += 16;
    doc.font('Helvetica-Bold').text('TOTAL:', 350, rowY); doc.text(`₹${parseFloat(invoice.totalAmount).toFixed(2)}`, 460, rowY); rowY += 16;
    doc.font('Helvetica').text('Amount Paid:', 350, rowY); doc.text(`₹${parseFloat(invoice.amountPaid).toFixed(2)}`, 460, rowY); rowY += 16;
    doc.font('Helvetica-Bold').text('Balance Due:', 350, rowY); doc.text(`₹${parseFloat(invoice.balanceDue).toFixed(2)}`, 460, rowY);

    doc.moveDown(2);
    doc.font('Helvetica').fontSize(9).text('Thank you for choosing us! See you again. 💅', { align: 'center' });

    doc.end();

    stream.on('finish', async () => {
      const pdfUrl = `/uploads/${filename}`;
      await prisma.invoice.update({ where: { id }, data: { pdfUrl } });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      fs.createReadStream(filepath).pipe(res);
    });
  } catch (err) { next(err); }
};

exports.getParloirInvoices = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const parlourId = req.admin.parlourId;
    const [invoices, total] = await Promise.all([
      prisma.invoice.findMany({ where: { parlourId }, include: { booking: { select: { bookingNumber: true, status: true } } }, orderBy: { issuedAt: 'desc' }, skip: (page - 1) * limit, take: parseInt(limit) }),
      prisma.invoice.count({ where: { parlourId } })
    ]);
    res.json({ success: true, invoices, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
};
