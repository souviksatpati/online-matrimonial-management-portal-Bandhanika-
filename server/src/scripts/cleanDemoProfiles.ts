import dotenv from 'dotenv';
dotenv.config();

import fs from 'node:fs/promises';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import { config } from '../config/index.js';

const prisma = new PrismaClient();

export async function cleanDemoProfiles() {
  if (process.env.NODE_ENV === 'production' || config.NODE_ENV === 'production') {
    throw new Error('CRITICAL: db:clean-demo is strictly forbidden in production.');
  }

  await prisma.$connect();

  const demoUsers = await prisma.$queryRaw<Array<{ id: string }>>`
    SELECT id FROM users WHERE is_demo = true
  `;

  if (demoUsers.length === 0) {
    return 0;
  }

  const demoIds = demoUsers.map((u) => u.id);
  const uploadDir = path.isAbsolute(config.LOCAL_PRIVATE_UPLOAD_DIR)
    ? config.LOCAL_PRIVATE_UPLOAD_DIR
    : path.resolve(process.cwd(), config.LOCAL_PRIVATE_UPLOAD_DIR);

  // Remove stored demo photo folders
  for (const id of demoIds) {
    await fs.rm(path.join(uploadDir, 'photos', id), { recursive: true, force: true }).catch(() => {});
  }

  // Delete demo users (cascades to profiles, photos, interests, connections, chats, etc.)
  await prisma.user.deleteMany({
    where: { id: { in: demoIds } },
  });

  return demoIds.length;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]).endsWith('cleanDemoProfiles.ts');
if (isDirectRun) {
  cleanDemoProfiles()
    .then(async (count) => {
      console.log(`Removed ${count} demo profile(s) and their private photos.`);
      await prisma.$disconnect();
    })
    .catch(async (err) => {
      console.error('db:clean-demo failed:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
