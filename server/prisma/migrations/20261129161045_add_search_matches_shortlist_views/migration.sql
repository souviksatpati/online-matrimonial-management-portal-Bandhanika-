-- AlterTable
ALTER TABLE "privacy_settings" ADD COLUMN     "profile_view_visibility" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "search_profiles" (
    "user_id" TEXT NOT NULL,
    "matrimony_id" VARCHAR(12) NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "gender" VARCHAR(20) NOT NULL,
    "age" INTEGER NOT NULL,
    "height_cm" INTEGER,
    "marital_status" VARCHAR(30),
    "religion" VARCHAR(50),
    "community" VARCHAR(80),
    "mother_tongue" VARCHAR(50),
    "highest_education" VARCHAR(100),
    "occupation" VARCHAR(120),
    "employment_type" VARCHAR(40),
    "annual_income" VARCHAR(60),
    "country" VARCHAR(80),
    "state" VARCHAR(80),
    "district" VARCHAR(80),
    "city" VARCHAR(80),
    "diet" VARCHAR(40),
    "smoking" VARCHAR(30),
    "drinking" VARCHAR(30),
    "verification_level" INTEGER NOT NULL DEFAULT 0,
    "has_approved_photo" BOOLEAN NOT NULL DEFAULT false,
    "main_photo_id" VARCHAR(100),
    "status" VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    "last_active_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "published_at" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "search_profiles_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "saved_searches" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "filters" JSONB NOT NULL,
    "last_used_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_searches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shortlisted_profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "shortlisted_user_id" TEXT NOT NULL,
    "private_note" VARCHAR(300),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shortlisted_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_views" (
    "id" TEXT NOT NULL,
    "profile_id" TEXT NOT NULL,
    "viewer_id" TEXT NOT NULL,
    "viewed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profile_views_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "match_feedback" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "target_user_id" TEXT NOT NULL,
    "reason" VARCHAR(60),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "match_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_recommendations" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "target_user_id" TEXT NOT NULL,
    "match_score" INTEGER NOT NULL,
    "is_mutual" BOOLEAN NOT NULL DEFAULT false,
    "reasons" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "batch_date" VARCHAR(12) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "key" VARCHAR(80) NOT NULL,
    "value" JSONB NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "blocked_users" (
    "id" TEXT NOT NULL,
    "blocker_id" TEXT NOT NULL,
    "blocked_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "blocked_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hidden_from_rules" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "rule_type" VARCHAR(30) NOT NULL,
    "match_value" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "hidden_from_rules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "search_profiles_matrimony_id_key" ON "search_profiles"("matrimony_id");

-- CreateIndex
CREATE INDEX "search_profiles_status_gender_age_idx" ON "search_profiles"("status", "gender", "age");

-- CreateIndex
CREATE INDEX "search_profiles_religion_mother_tongue_idx" ON "search_profiles"("religion", "mother_tongue");

-- CreateIndex
CREATE INDEX "search_profiles_country_state_district_city_idx" ON "search_profiles"("country", "state", "district", "city");

-- CreateIndex
CREATE INDEX "search_profiles_verification_level_has_approved_photo_idx" ON "search_profiles"("verification_level", "has_approved_photo");

-- CreateIndex
CREATE INDEX "search_profiles_last_active_at_idx" ON "search_profiles"("last_active_at");

-- CreateIndex
CREATE INDEX "search_profiles_published_at_idx" ON "search_profiles"("published_at");

-- CreateIndex
CREATE INDEX "saved_searches_user_id_idx" ON "saved_searches"("user_id");

-- CreateIndex
CREATE INDEX "shortlisted_profiles_user_id_created_at_idx" ON "shortlisted_profiles"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "shortlisted_profiles_user_id_shortlisted_user_id_key" ON "shortlisted_profiles"("user_id", "shortlisted_user_id");

-- CreateIndex
CREATE INDEX "profile_views_profile_id_viewed_at_idx" ON "profile_views"("profile_id", "viewed_at");

-- CreateIndex
CREATE INDEX "profile_views_viewer_id_viewed_at_idx" ON "profile_views"("viewer_id", "viewed_at");

-- CreateIndex
CREATE INDEX "match_feedback_user_id_idx" ON "match_feedback"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "match_feedback_user_id_target_user_id_key" ON "match_feedback"("user_id", "target_user_id");

-- CreateIndex
CREATE INDEX "daily_recommendations_user_id_batch_date_idx" ON "daily_recommendations"("user_id", "batch_date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_recommendations_user_id_target_user_id_batch_date_key" ON "daily_recommendations"("user_id", "target_user_id", "batch_date");

-- CreateIndex
CREATE INDEX "blocked_users_blocker_id_idx" ON "blocked_users"("blocker_id");

-- CreateIndex
CREATE INDEX "blocked_users_blocked_id_idx" ON "blocked_users"("blocked_id");

-- CreateIndex
CREATE UNIQUE INDEX "blocked_users_blocker_id_blocked_id_key" ON "blocked_users"("blocker_id", "blocked_id");

-- CreateIndex
CREATE INDEX "hidden_from_rules_user_id_rule_type_idx" ON "hidden_from_rules"("user_id", "rule_type");

-- AddForeignKey
ALTER TABLE "search_profiles" ADD CONSTRAINT "search_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_searches" ADD CONSTRAINT "saved_searches_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlisted_profiles" ADD CONSTRAINT "shortlisted_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shortlisted_profiles" ADD CONSTRAINT "shortlisted_profiles_shortlisted_user_id_fkey" FOREIGN KEY ("shortlisted_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_profile_id_fkey" FOREIGN KEY ("profile_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_views" ADD CONSTRAINT "profile_views_viewer_id_fkey" FOREIGN KEY ("viewer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_feedback" ADD CONSTRAINT "match_feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_recommendations" ADD CONSTRAINT "daily_recommendations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocked_users" ADD CONSTRAINT "blocked_users_blocker_id_fkey" FOREIGN KEY ("blocker_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blocked_users" ADD CONSTRAINT "blocked_users_blocked_id_fkey" FOREIGN KEY ("blocked_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hidden_from_rules" ADD CONSTRAINT "hidden_from_rules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
