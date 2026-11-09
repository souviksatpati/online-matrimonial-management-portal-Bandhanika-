import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    testTimeout: 30000,
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/matrimonial_portal_test?schema=public',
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
