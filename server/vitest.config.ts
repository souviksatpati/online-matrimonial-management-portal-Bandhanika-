import { defineConfig } from 'vitest/config';
import dotenv from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverDirectory = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(serverDirectory, '.env') });

const applicationDatabaseUrl = process.env.DATABASE_URL;
const configuredTestDatabaseUrl = process.env.TEST_DATABASE_URL;
if (!configuredTestDatabaseUrl && !applicationDatabaseUrl) {
  throw new Error('Set DATABASE_URL or TEST_DATABASE_URL before running server tests.');
}

const testDatabase = new URL(configuredTestDatabaseUrl || applicationDatabaseUrl!);
if (!configuredTestDatabaseUrl) {
  const applicationDatabaseName = testDatabase.pathname.split('/').filter(Boolean).pop();
  if (!applicationDatabaseName) throw new Error('DATABASE_URL must include a database name.');
  testDatabase.pathname = `/${applicationDatabaseName}_test`;
}

if (applicationDatabaseUrl) {
  const applicationDatabase = new URL(applicationDatabaseUrl);
  if (testDatabase.origin === applicationDatabase.origin && testDatabase.pathname === applicationDatabase.pathname) {
    throw new Error('Server tests must use a separate test database, not DATABASE_URL.');
  }
}

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    testTimeout: 30000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: testDatabase.toString(),
      SESSION_SECRET: 'test_session_secret_change_me_to_a_minimum_32_characters_long_key_now!',
      CSRF_SECRET: 'test_csrf_secret_change_me_to_a_minimum_32_characters_long_key_now!!',
      CORS_ALLOWED_ORIGINS: 'http://localhost:5173,http://localhost:3000',
      ARGON2_MEMORY_COST: '4096',
      ARGON2_TIME_COST: '2',
      ARGON2_PARALLELISM: '1',
      NOTIFICATION_PROVIDER: 'mock',
    },
  },
});
