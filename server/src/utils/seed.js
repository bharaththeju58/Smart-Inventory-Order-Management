import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import User, { USER_ROLES } from '../models/User.js';
import { seedSampleCatalogAndOrders } from './seedData.js';

dotenv.config();

async function runSeed() {
  const adminEmail = (
    process.env.SEED_ADMIN_EMAIL ||
    process.env.ADMIN_EMAIL ||
    'admin@smartinventory.io'
  ).trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD;
  const userPassword = process.env.SEED_USER_PASSWORD || adminPassword;

  if (!adminPassword) {
    console.error(
      'ERROR: SEED_ADMIN_PASSWORD environment variable is required to run the seed script securely.\n' +
        'Example: SEED_ADMIN_PASSWORD="YourStrongPassword123!" npm run seed'
    );
    process.exit(1);
  }

  await connectDB();

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    admin = await User.create({
      name: 'System Administrator',
      email: adminEmail,
      passwordHash,
      role: USER_ROLES.ADMIN,
      isActive: true,
    });
    console.log(`Created Admin account: ${admin.email}`);
  } else {
    console.log(`Admin account already exists: ${admin.email}`);
  }

  const result = await seedSampleCatalogAndOrders({
    adminUser: admin,
    teamPassword: userPassword,
  });

  if (result.skipped) {
    console.log('Catalog already populated; skipped sample catalog insertion.');
  } else {
    console.log('Seed completed:', result);
  }

  await disconnectDB();
}

runSeed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
