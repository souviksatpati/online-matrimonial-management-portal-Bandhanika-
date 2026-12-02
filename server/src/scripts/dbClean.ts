import dotenv from 'dotenv';
dotenv.config();

import fs from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/index.js';

const prisma = new PrismaClient();

const APP_TABLES = [
  'webhook_events',
  'invoices',
  'payment_refunds',
  'payment_transactions',
  'subscriptions',
  'account_recovery_requests',
  'data_deletion_requests',
  'notification_delivery_logs',
  'delegate_consent_events',
  'profile_delegates',
  'verification_requests',
  'support_ticket_messages',
  'support_requests',
  'user_risk_scores',
  'moderation_actions',
  'moderation_flags',
  'report_status_history',
  'report_evidence',
  'reports',
  'message_read_receipts',
  'messages',
  'conversation_members',
  'conversations',
  'entitlements',
  'notification_preferences',
  'notifications',
  'contact_share_logs',
  'contact_share_requests',
  'connection_history',
  'connections',
  'interest_requests',
  'hidden_from_rules',
  'blocked_users',
  'daily_recommendations',
  'match_feedback',
  'profile_views',
  'shortlisted_profiles',
  'saved_searches',
  'search_profiles',
  'photo_access_logs',
  'photo_access_requests',
  'photo_hashes',
  'profile_photos',
  'profile_horoscope_details',
  'privacy_settings',
  'preference_values',
  'partner_preferences',
  'user_addresses',
  'family_details',
  'career_details',
  'education_details',
  'personal_details',
  'profiles',
  'user_verifications',
  'account_activity',
  'user_consents',
  'otp_verifications',
  'account_sessions',
  'users',
];

async function askConfirmation(): Promise<boolean> {
  if (process.argv.includes('--yes') || process.env.CONFIRM_DB_CLEAN === 'YES') {
    return true;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const answer = await new Promise<string>((resolve) => {
    rl.question(
      'WARNING: This will wipe ALL application data (users, profiles, photos, chats, etc.) in the DEVELOPMENT database.\nPreserves schema, migrations, plans, settings, reference lists, and admin accounts.\nType YES to continue: ',
      resolve
    );
  });
  rl.close();
  return answer.trim() === 'YES';
}

export async function cleanDevDatabase() {
  if (process.env.NODE_ENV === 'production' || config.NODE_ENV === 'production') {
    throw new Error('CRITICAL: db:clean is strictly forbidden in production.');
  }

  await prisma.$connect();

  // Truncate all application tables in a single CASCADE statement, preserving reference & admin tables
  const quotedTables = APP_TABLES.map((t) => `"${t}"`).join(', ');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${quotedTables} RESTART IDENTITY CASCADE;`);

  // Clear local private-uploads directory contents
  const uploadDir = path.isAbsolute(config.LOCAL_PRIVATE_UPLOAD_DIR)
    ? config.LOCAL_PRIVATE_UPLOAD_DIR
    : path.resolve(process.cwd(), config.LOCAL_PRIVATE_UPLOAD_DIR);

  try {
    const entries = await fs.readdir(uploadDir, { withFileTypes: true });
    for (const entry of entries) {
      await fs.rm(path.join(uploadDir, entry.name), { recursive: true, force: true });
    }
  } catch (err: unknown) {
    const code = (err as { code?: string }).code;
    if (code !== 'ENOENT') throw err;
  }
}

async function main() {
  if (process.env.NODE_ENV === 'production' || config.NODE_ENV === 'production') {
    console.error('CRITICAL: db:clean cannot run in production.');
    process.exit(1);
  }

  const confirmed = await askConfirmation();
  if (!confirmed) {
    console.log('Cancelled. No data was deleted.');
    process.exit(0);
  }

  await cleanDevDatabase();
  console.log('Development application data and local private-uploads cleared.');
  await prisma.$disconnect();
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]).endsWith('dbClean.ts');
if (isDirectRun) {
  main().catch(async (err) => {
    console.error('db:clean failed:', err);
    await prisma.$disconnect();
    process.exit(1);
  });
}
