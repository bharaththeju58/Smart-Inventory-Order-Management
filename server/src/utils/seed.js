import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'url';
import { connectDB, disconnectDB, getConfiguredMongoUri, getDatabaseMode } from '../config/db.js';
import User, { USER_ROLES } from '../models/User.js';
import { seedSampleCatalogAndOrders } from './seedData.js';
import { isValidEmail } from './validation.js';

dotenv.config();

export function hasProductionSeedApproval(argv = process.argv.slice(2), env = process.env) {
  if (env.NODE_ENV !== 'production') {
    return true;
  }
  return env.ALLOW_PRODUCTION_SEED === 'true' || argv.includes('--confirm');
}

export async function runSeed({
  argv = process.argv.slice(2),
  env = process.env,
  manageConnection = true,
} = {}) {
  const isProduction = env.NODE_ENV === 'production';

  if (isProduction && !hasProductionSeedApproval(argv, env)) {
    throw new Error(
      'Production seed aborted: set ALLOW_PRODUCTION_SEED=true (or run `npm run seed:prod` / pass `--confirm`) to confirm seeding production.'
    );
  }

  if (isProduction && !getConfiguredMongoUri(env.MONGODB_URI || env.MONGO_URI)) {
    throw new Error(
      'MONGODB_URI environment variable is required when running the seed script in production.'
    );
  }

  if (manageConnection) {
    await connectDB();
  }

  try {
    const dbMode = getDatabaseMode();
    console.log(`Connected to database (${dbMode} mode).`);

    // Never create a duplicate Admin account or modify an existing Admin's password
    let admin = await User.findOne({ role: USER_ROLES.ADMIN });

    if (!admin) {
      const adminEmail = (
        env.SEED_ADMIN_EMAIL ||
        env.ADMIN_EMAIL ||
        'admin@smartinventory.io'
      )
        .trim()
        .toLowerCase();
      const adminPassword = env.SEED_ADMIN_PASSWORD || env.ADMIN_PASSWORD;

      if (!adminPassword) {
        throw new Error(
          'No Admin account exists yet. Set ADMIN_PASSWORD or SEED_ADMIN_PASSWORD (min 8 chars) to create the initial Admin safely.'
        );
      }
      if (!isValidEmail(adminEmail)) {
        throw new Error('Admin email must be a valid email address.');
      }
      if (String(adminPassword).length < 8) {
        throw new Error('Admin password must be at least 8 characters.');
      }

      const passwordHash = await bcrypt.hash(String(adminPassword), 12);
      admin = await User.create({
        name: (env.ADMIN_NAME || 'System Administrator').trim(),
        email: adminEmail,
        passwordHash,
        role: USER_ROLES.ADMIN,
        isActive: true,
      });
      console.log(`Created initial Admin account: ${admin.email}`);
    } else {
      console.log(`Using existing Admin account without modification: ${admin.email}`);
    }

    const createTeamUsers =
      env.SEED_CREATE_TEAM_USERS === 'true' && Boolean(env.SEED_USER_PASSWORD);

    const result = await seedSampleCatalogAndOrders({
      adminUser: admin,
      teamPassword: env.SEED_USER_PASSWORD,
      createTeamUsers,
    });

    if (result.skipped) {
      console.log('All sample records already exist; no duplicate records inserted.');
    } else {
      console.log('Seed completed safely:', result);
    }

    return result;
  } finally {
    if (manageConnection) {
      await disconnectDB();
    }
  }
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectExecution) {
  runSeed()
    .then(() => {
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err?.message || err);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}
