-- AlterTable
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "has_password" BOOLEAN NOT NULL DEFAULT true;

-- Case-insensitive unique index on trimmed email
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_lower_key" ON "users" (LOWER(TRIM("email")));
