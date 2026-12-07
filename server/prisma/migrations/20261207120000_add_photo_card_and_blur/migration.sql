-- Add card_key and blur_data_url columns to profile_photos
ALTER TABLE "profile_photos"
  ADD COLUMN IF NOT EXISTS "card_key" VARCHAR(255),
  ADD COLUMN IF NOT EXISTS "blur_data_url" TEXT;
