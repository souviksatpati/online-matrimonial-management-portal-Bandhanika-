-- Add name_display privacy setting and search performance indexes
ALTER TABLE "privacy_settings" ADD COLUMN IF NOT EXISTS "name_display" VARCHAR(20) NOT NULL DEFAULT 'first_initial';
CREATE INDEX IF NOT EXISTS "idx_search_profiles_status_gender_age" ON "search_profiles" ("status", "gender", "age");
CREATE INDEX IF NOT EXISTS "idx_search_profiles_status_published" ON "search_profiles" ("status", "published_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_search_profiles_status_active" ON "search_profiles" ("status", "last_active_at" DESC);
