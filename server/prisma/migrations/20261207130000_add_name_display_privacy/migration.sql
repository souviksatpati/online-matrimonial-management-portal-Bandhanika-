-- Add name_display setting to privacy_settings
ALTER TABLE "privacy_settings"
  ADD COLUMN IF NOT EXISTS "name_display" VARCHAR(30) NOT NULL DEFAULT 'first_last_initial';
