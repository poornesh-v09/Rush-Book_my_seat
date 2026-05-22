// ============================================================
// SEED FILE — Populates database with sample data for Rush Parlour
// Run: npm run db:seed
// ============================================================

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // ── Create Parlour ────────────────────────────────────────
  const parlour = await prisma.parlour.upsert({
    where: { slug: 'rush-parlour' },
    update: {},
    create: {
      name: 'Rush Parlour',
      slug: 'rush-parlour',
      tagline: 'Look Good. Feel Great.',
      phone: '+91-9876543210',
      email: 'hello@rushparlour.com',
      address: '42, Anna Salai, T. Nagar',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600017',
      gstNumber: '33AABCT1332L1ZU',
      advancePercent: 30,
      tokenAmount: 200,
      slotLockMinutes: 10,
    },
  });

  console.log(`✅ Parlour created: ${parlour.name}`);

  // ── Create Services ───────────────────────────────────────
  const servicesData = [
    { name: 'Haircut & Styling', category: 'Hair', durationMins: 45, price: 499, description: 'Professional haircut with blow dry and styling' },
    { name: 'Hair Colour (Global)', category: 'Hair', durationMins: 120, price: 1999, description: 'Full head global colour with premium products' },
    { name: 'Highlights', category: 'Hair', durationMins: 90, price: 2499, description: 'Partial or full highlights' },
    { name: 'Keratin Treatment', category: 'Hair', durationMins: 180, price: 3999, description: 'Smoothening keratin treatment for 3 months' },
    { name: 'Head Massage', category: 'Hair', durationMins: 30, price: 299, description: 'Relaxing oil head massage' },
    { name: 'Facial (Basic)', category: 'Skin', durationMins: 60, price: 799, description: 'Deep cleansing basic facial' },
    { name: 'Facial (Premium)', category: 'Skin', durationMins: 75, price: 1499, description: 'Premium anti-aging facial with serum' },
    { name: 'Cleanup', category: 'Skin', durationMins: 30, price: 399, description: 'Quick skin cleanup and refresh' },
    { name: 'Bleach (Face)', category: 'Skin', durationMins: 30, price: 349, description: 'Face bleach with soothing mask' },
    { name: 'Waxing (Full Arms)', category: 'Skin', durationMins: 30, price: 249, description: 'Full arms waxing' },
    { name: 'Waxing (Full Legs)', category: 'Skin', durationMins: 45, price: 349, description: 'Full legs waxing' },
    { name: 'Manicure (Classic)', category: 'Nail', durationMins: 45, price: 499, description: 'Classic manicure with nail paint' },
    { name: 'Pedicure (Classic)', category: 'Nail', durationMins: 45, price: 549, description: 'Classic pedicure with nail paint' },
    { name: 'Gel Nails', category: 'Nail', durationMins: 60, price: 999, description: 'Gel nail extension with design' },
    { name: 'Bridal Makeup', category: 'Makeup', durationMins: 120, price: 4999, description: 'Full bridal makeup with airbrush' },
    { name: 'Party Makeup', category: 'Makeup', durationMins: 60, price: 1499, description: 'Party-ready glam makeup look' },
    { name: 'Eyebrow Threading', category: 'Skin', durationMins: 15, price: 49, description: 'Precise eyebrow shaping' },
    { name: 'Upper Lip Threading', category: 'Skin', durationMins: 10, price: 29, description: 'Upper lip hair removal' },
  ];

  const services = [];
  for (const s of servicesData) {
    const service = await prisma.service.upsert({
      where: { id: `seed-service-${s.name.replace(/\s+/g, '-').toLowerCase()}` },
      update: {},
      create: {
        id: `seed-service-${s.name.replace(/\s+/g, '-').toLowerCase()}`,
        parlourId: parlour.id,
        ...s,
        gstPercent: 18,
      },
    });
    services.push(service);
  }
  console.log(`✅ ${services.length} services created`);

  // ── Create Staff ──────────────────────────────────────────
  const staffData = [
    { name: 'Priya Rajan', role: 'SENIOR', phone: '+91-9811223344', bio: '8 years experience. Expert in hair colour & bridal makeup.' },
    { name: 'Kavitha Devi', role: 'STYLIST', phone: '+91-9822334455', bio: '5 years experience. Specialist in skincare & nail art.' },
    { name: 'Deepa Lakshmi', role: 'STYLIST', phone: '+91-9833445566', bio: '3 years experience. Hair cutting & styling expert.' },
    { name: 'Anitha Krishnan', role: 'MANAGER', phone: '+91-9844556677', bio: 'Salon manager with 10 years experience.' },
  ];

  const staffMembers = [];
  for (const s of staffData) {
    const staff = await prisma.staff.upsert({
      where: { id: `seed-staff-${s.name.replace(/\s+/g, '-').toLowerCase()}` },
      update: {},
      create: {
        id: `seed-staff-${s.name.replace(/\s+/g, '-').toLowerCase()}`,
        parlourId: parlour.id,
        ...s,
      },
    });
    staffMembers.push(staff);
  }
  console.log(`✅ ${staffMembers.length} staff members created`);

  // ── Create time slots for next 7 days ─────────────────────
  const times = [
    { start: '09:00', end: '10:00' }, { start: '10:00', end: '11:00' },
    { start: '11:00', end: '12:00' }, { start: '12:00', end: '13:00' },
    { start: '14:00', end: '15:00' }, { start: '15:00', end: '16:00' },
    { start: '16:00', end: '17:00' }, { start: '17:00', end: '18:00' },
    { start: '18:00', end: '19:00' },
  ];

  let slotCount = 0;
  for (let day = 0; day < 7; day++) {
    const date = new Date();
    date.setDate(date.getDate() + day);
    date.setHours(0, 0, 0, 0);

    for (const staff of staffMembers) {
      for (const time of times) {
        try {
          await prisma.slot.upsert({
            where: {
              parlourId_staffId_date_startTime: {
                parlourId: parlour.id,
                staffId: staff.id,
                date,
                startTime: time.start,
              },
            },
            update: {},
            create: {
              parlourId: parlour.id,
              staffId: staff.id,
              date,
              startTime: time.start,
              endTime: time.end,
              status: 'AVAILABLE',
            },
          });
          slotCount++;
        } catch (e) { /* skip duplicates */ }
      }
    }
  }
  console.log(`✅ ${slotCount} slots created for next 7 days`);

  // ── Create Admin Users ────────────────────────────────────
  const adminPassword = await bcrypt.hash(process.env.ADMIN_DEFAULT_PASSWORD || 'Admin@123', 12);

  await prisma.adminUser.upsert({
    where: { email: 'admin@rushparlour.com' },
    update: {},
    create: {
      name: 'Super Admin',
      email: 'admin@rushparlour.com',
      passwordHash: adminPassword,
      role: 'SUPER_ADMIN',
      parlourId: null,
    },
  });

  await prisma.adminUser.upsert({
    where: { email: 'owner@rushparlour.com' },
    update: {},
    create: {
      name: 'Rush Owner',
      email: 'owner@rushparlour.com',
      passwordHash: adminPassword,
      role: 'OWNER',
      parlourId: parlour.id,
    },
  });

  console.log('✅ Admin users created');
  console.log('');
  console.log('🎉 Seeding complete!');
  console.log('');
  console.log('Admin Credentials:');
  console.log('  Super Admin: admin@rushparlour.com / Admin@123');
  console.log('  Owner:       owner@rushparlour.com / Admin@123');
  console.log('');
  console.log('Client Site:  http://localhost:3000');
  console.log('Admin Panel:  http://localhost:3000/admin');
  console.log('API Health:   http://localhost:5000/health');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
