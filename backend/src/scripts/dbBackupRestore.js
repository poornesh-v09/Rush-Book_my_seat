// ============================================================
// DATABASE BACKUP & RESTORE UTILITY
// Natively backups/restores database as raw JSON files
// Run: node src/scripts/dbBackupRestore.js --backup
// Run: node src/scripts/dbBackupRestore.js --restore
// ============================================================

const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

const BACKUP_DIR = path.join(__dirname, '..', '..', 'backups');

// Models in delete order (child to parent) to avoid foreign key violations
const deleteOrder = [
  'notification',
  'invoice',
  'payment',
  'bookingItem',
  'booking',
  'slot',
  'otpLog',
  'clientParlour',
  'staffService',
  'staff',
  'service',
  'client',
  'adminUser',
  'parlour',
];

// Models in insertion order (parent to child)
const insertOrder = [
  'parlour',
  'client',
  'adminUser',
  'service',
  'staff',
  'staffService',
  'clientParlour',
  'otpLog',
  'slot',
  'booking',
  'bookingItem',
  'payment',
  'invoice',
  'notification',
];

async function backup() {
  console.log('📦 Starting database backup...');
  
  if (!fs.existsSync(BACKUP_DIR)) {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUP_DIR, `backup-${timestamp}.json`);
  const data = {};

  try {
    for (const model of insertOrder) {
      console.log(`  Reading ${model} table...`);
      data[model] = await prisma[model].findMany();
    }

    fs.writeFileSync(backupPath, JSON.stringify(data, null, 2), 'utf-8');
    console.log(`\n🎉 Backup successfully saved to:\n   ${backupPath}`);
    console.log(`   Keep this file safe! If you lose data, run the restore command.`);
  } catch (err) {
    console.error('❌ Backup failed:', err);
  }
}

async function restore() {
  console.log('🔄 Starting database restore process...');

  if (!fs.existsSync(BACKUP_DIR)) {
    console.error('❌ Backups directory not found. Create a backup first!');
    return;
  }

  // Find the latest backup file
  const files = fs.readdirSync(BACKUP_DIR)
    .filter(f => f.startsWith('backup-') && f.endsWith('.json'))
    .sort()
    .reverse();

  if (files.length === 0) {
    console.error('❌ No backup files found in the backups/ directory.');
    return;
  }

  const latestFile = files[0];
  const backupPath = path.join(BACKUP_DIR, latestFile);
  console.log(`📂 Found latest backup file: ${latestFile}`);
  
  try {
    const data = JSON.parse(fs.readFileSync(backupPath, 'utf-8'));

    console.log('⚠️  Clearing existing database tables...');
    for (const model of deleteOrder) {
      console.log(`  Deleting records from ${model}...`);
      await prisma[model].deleteMany();
    }

    console.log('📥 Restoring original database data...');
    for (const model of insertOrder) {
      const records = data[model];
      if (records && records.length > 0) {
        console.log(`  Restoring ${records.length} records into ${model}...`);
        
        // Convert date strings back to Date objects
        const parsedRecords = records.map(r => {
          const parsed = { ...r };
          // Check common date fields and parse them
          const dateFields = ['createdAt', 'updatedAt', 'expiresAt', 'date', 'lastLogin', 'completedAt', 'issuedAt', 'sentAt', 'dob', 'lockedUntil'];
          for (const field of dateFields) {
            if (parsed[field]) parsed[field] = new Date(parsed[field]);
          }
          return parsed;
        });

        await prisma[model].createMany({
          data: parsedRecords,
        });
      }
    }

    console.log('\n🎉 Database restore completed successfully!');
    console.log('   All data has been restored to its exact original state.');
  } catch (err) {
    console.error('❌ Restore failed:', err);
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--backup')) {
    await backup();
  } else if (args.includes('--restore')) {
    await restore();
  } else {
    console.log('Usage:');
    console.log('  node src/scripts/dbBackupRestore.js --backup');
    console.log('  node src/scripts/dbBackupRestore.js --restore');
  }
  await prisma.$disconnect();
}

main();
