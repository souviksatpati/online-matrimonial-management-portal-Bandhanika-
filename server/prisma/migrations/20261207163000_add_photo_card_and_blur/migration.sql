-- Add card_key (480px WebP) and blur_data_url (~20px WebP base64) to profile_photos
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "card_key" VARCHAR(255);
ALTER TABLE "profile_photos" ADD COLUMN IF NOT EXISTS "blur_data_url" TEXT;
