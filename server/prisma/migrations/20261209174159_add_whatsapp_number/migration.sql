-- DropIndex
DROP INDEX "idx_search_profiles_status_active";

-- DropIndex
DROP INDEX "idx_search_profiles_status_published";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "whatsapp_number" VARCHAR(20);
