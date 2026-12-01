-- CreateTable
CREATE TABLE "profiles" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
    "completeness_percent" INTEGER NOT NULL DEFAULT 0,
    "created_by" VARCHAR(30) NOT NULL DEFAULT 'self',
    "family_managed" BOOLEAN NOT NULL DEFAULT false,
    "owner_consent_status" VARCHAR(30) NOT NULL DEFAULT 'not_required',
    "accuracy_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "current_step" INTEGER NOT NULL DEFAULT 1,
    "published_at" TIMESTAMPTZ(6),
    "last_saved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "personal_details" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "marital_status" VARCHAR(30),
    "height_cm" INTEGER,
    "height_ft_in" VARCHAR(16),
    "weight_kg" INTEGER,
    "religion" VARCHAR(50),
    "mother_tongue" VARCHAR(50),
    "community" VARCHAR(80),
    "caste" VARCHAR(80),
    "sub_caste" VARCHAR(80),
    "religion_details" JSONB,
    "manglik_status" VARCHAR(30),
    "diet" VARCHAR(40),
    "smoking" VARCHAR(30),
    "drinking" VARCHAR(30),
    "blood_group" VARCHAR(10),
    "disability_info" VARCHAR(250),
    "about_yourself" TEXT,
    "hobbies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "other_hobbies" VARCHAR(250),
    "lifestyle_description" TEXT,
    "has_children" VARCHAR(20),
    "children_count" INTEGER,
    "children_living_with" VARCHAR(40),
    "willing_to_relocate" VARCHAR(20),
    "relocate_location" VARCHAR(120),
    "settle_abroad" VARCHAR(20),
    "citizenship_status" VARCHAR(60),
    "open_to_inter_caste" VARCHAR(30),
    "wants_children" VARCHAR(30),
    "wedding_timeline" VARCHAR(40),
    "languages_known" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "personal_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "education_details" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "highest_education" VARCHAR(100) NOT NULL,
    "degree" VARCHAR(120) NOT NULL,
    "college" VARCHAR(160) NOT NULL,
    "other_qualifications" VARCHAR(200),
    "year_of_completion" VARCHAR(10),
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "education_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "career_details" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "occupation" VARCHAR(120) NOT NULL,
    "employment_type" VARCHAR(40) NOT NULL,
    "company_name" VARCHAR(160),
    "designation" VARCHAR(120) NOT NULL,
    "annual_income" VARCHAR(60) NOT NULL,
    "work_location" VARCHAR(120) NOT NULL,
    "description" TEXT,
    "show_industry_only" BOOLEAN NOT NULL DEFAULT false,
    "reveal_income_to_accepted_only" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "career_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "family_details" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "father_name" VARCHAR(120),
    "father_occupation" VARCHAR(120),
    "mother_name" VARCHAR(120),
    "mother_occupation" VARCHAR(120),
    "family_type" VARCHAR(40),
    "family_status" VARCHAR(60),
    "family_values" VARCHAR(40),
    "brothers_count" INTEGER NOT NULL DEFAULT 0,
    "married_brothers_count" INTEGER NOT NULL DEFAULT 0,
    "sisters_count" INTEGER NOT NULL DEFAULT 0,
    "married_sisters_count" INTEGER NOT NULL DEFAULT 0,
    "family_residence" VARCHAR(120),
    "native_place" VARCHAR(120),
    "about_family" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "family_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_addresses" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "country" VARCHAR(80) NOT NULL DEFAULT 'India',
    "state" VARCHAR(80) NOT NULL,
    "district" VARCHAR(80) NOT NULL,
    "city" VARCHAR(80) NOT NULL,
    "area_locality" VARCHAR(120),
    "pin_code" VARCHAR(12),
    "residence_type" VARCHAR(40),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "user_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "partner_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "partner_gender" VARCHAR(20) NOT NULL DEFAULT 'any',
    "age_min" INTEGER NOT NULL DEFAULT 18,
    "age_max" INTEGER NOT NULL DEFAULT 40,
    "age_priority" VARCHAR(20) NOT NULL DEFAULT 'preferred',
    "height_min_cm" INTEGER NOT NULL DEFAULT 140,
    "height_max_cm" INTEGER NOT NULL DEFAULT 200,
    "height_priority" VARCHAR(20) NOT NULL DEFAULT 'preferred',
    "religion_priority" VARCHAR(20) NOT NULL DEFAULT 'preferred',
    "mother_tongue_priority" VARCHAR(20) NOT NULL DEFAULT 'preferred',
    "marital_priority" VARCHAR(20) NOT NULL DEFAULT 'preferred',
    "education_priority" VARCHAR(20) NOT NULL DEFAULT 'preferred',
    "min_income" VARCHAR(60),
    "income_priority" VARCHAR(20) NOT NULL DEFAULT 'no_preference',
    "preferred_country" VARCHAR(80),
    "preferred_state" VARCHAR(80),
    "preferred_district" VARCHAR(80),
    "preferred_city" VARCHAR(80),
    "location_priority" VARCHAR(20) NOT NULL DEFAULT 'no_preference',
    "diet_priority" VARCHAR(20) NOT NULL DEFAULT 'no_preference',
    "smoking" VARCHAR(20) NOT NULL DEFAULT 'no_preference',
    "drinking" VARCHAR(20) NOT NULL DEFAULT 'no_preference',
    "manglik" VARCHAR(20) NOT NULL DEFAULT 'no_preference',
    "has_children" VARCHAR(20) NOT NULL DEFAULT 'open',
    "wants_children" VARCHAR(20) NOT NULL DEFAULT 'open',
    "willing_to_relocate" VARCHAR(20) NOT NULL DEFAULT 'open',
    "open_to_inter_caste" VARCHAR(20) NOT NULL DEFAULT 'open',
    "settle_abroad" VARCHAR(20) NOT NULL DEFAULT 'open',
    "verified_only" BOOLEAN NOT NULL DEFAULT false,
    "photo_only" BOOLEAN NOT NULL DEFAULT false,
    "exclude_same_gotra" BOOLEAN NOT NULL DEFAULT false,
    "expectations" TEXT,
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "partner_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "preference_values" (
    "id" TEXT NOT NULL,
    "preference_id" TEXT NOT NULL,
    "field_name" VARCHAR(40) NOT NULL,
    "value" VARCHAR(120) NOT NULL,
    "priority" VARCHAR(20) NOT NULL DEFAULT 'preferred',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "preference_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "privacy_settings" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "weight_visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
    "caste_visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
    "blood_group_visibility" VARCHAR(20) NOT NULL DEFAULT 'connections',
    "disability_visibility" VARCHAR(20) NOT NULL DEFAULT 'only_me',
    "children_visibility" VARCHAR(20) NOT NULL DEFAULT 'only_me',
    "citizenship_visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
    "birth_visibility" VARCHAR(20) NOT NULL DEFAULT 'only_me',
    "income_visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
    "company_visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
    "family_visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
    "contact_visibility" VARCHAR(20) NOT NULL DEFAULT 'only_me',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "privacy_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_horoscope_details" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "birth_time_enc" TEXT,
    "birth_place_enc" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profile_horoscope_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reference_categories" (
    "id" TEXT NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(250),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reference_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reference_values" (
    "id" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "value" VARCHAR(120) NOT NULL,
    "label" VARCHAR(120) NOT NULL,
    "parent_value" VARCHAR(120),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reference_values_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_user_id_key" ON "profiles"("user_id");

-- CreateIndex
CREATE INDEX "profiles_status_idx" ON "profiles"("status");

-- CreateIndex
CREATE UNIQUE INDEX "personal_details_user_id_key" ON "personal_details"("user_id");

-- CreateIndex
CREATE INDEX "personal_details_marital_status_idx" ON "personal_details"("marital_status");

-- CreateIndex
CREATE INDEX "personal_details_religion_idx" ON "personal_details"("religion");

-- CreateIndex
CREATE INDEX "personal_details_mother_tongue_idx" ON "personal_details"("mother_tongue");

-- CreateIndex
CREATE INDEX "education_details_user_id_idx" ON "education_details"("user_id");

-- CreateIndex
CREATE INDEX "career_details_user_id_idx" ON "career_details"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "family_details_user_id_key" ON "family_details"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_addresses_user_id_key" ON "user_addresses"("user_id");

-- CreateIndex
CREATE INDEX "user_addresses_country_state_district_city_idx" ON "user_addresses"("country", "state", "district", "city");

-- CreateIndex
CREATE UNIQUE INDEX "partner_preferences_user_id_key" ON "partner_preferences"("user_id");

-- CreateIndex
CREATE INDEX "preference_values_preference_id_field_name_idx" ON "preference_values"("preference_id", "field_name");

-- CreateIndex
CREATE UNIQUE INDEX "privacy_settings_user_id_key" ON "privacy_settings"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "profile_horoscope_details_user_id_key" ON "profile_horoscope_details"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "reference_categories_code_key" ON "reference_categories"("code");

-- CreateIndex
CREATE INDEX "reference_values_category_id_parent_value_idx" ON "reference_values"("category_id", "parent_value");

-- AddForeignKey
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "personal_details" ADD CONSTRAINT "personal_details_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "education_details" ADD CONSTRAINT "education_details_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "career_details" ADD CONSTRAINT "career_details_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_details" ADD CONSTRAINT "family_details_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_addresses" ADD CONSTRAINT "user_addresses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "partner_preferences" ADD CONSTRAINT "partner_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "preference_values" ADD CONSTRAINT "preference_values_preference_id_fkey" FOREIGN KEY ("preference_id") REFERENCES "partner_preferences"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "privacy_settings" ADD CONSTRAINT "privacy_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_horoscope_details" ADD CONSTRAINT "profile_horoscope_details_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reference_values" ADD CONSTRAINT "reference_values_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "reference_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Check Constraints (Step 2)
ALTER TABLE "personal_details"
  ADD CONSTRAINT "chk_personal_height_range" CHECK ("height_cm" IS NULL OR ("height_cm" >= 90 AND "height_cm" <= 250));

ALTER TABLE "family_details"
  ADD CONSTRAINT "chk_family_married_brothers" CHECK ("brothers_count" >= 0 AND "married_brothers_count" >= 0 AND "married_brothers_count" <= "brothers_count"),
  ADD CONSTRAINT "chk_family_married_sisters" CHECK ("sisters_count" >= 0 AND "married_sisters_count" >= 0 AND "married_sisters_count" <= "sisters_count");

ALTER TABLE "partner_preferences"
  ADD CONSTRAINT "chk_pref_age_range" CHECK ("age_min" >= 18 AND "age_max" >= "age_min" AND "age_max" <= 80),
  ADD CONSTRAINT "chk_pref_height_range" CHECK ("height_min_cm" >= 90 AND "height_max_cm" >= "height_min_cm" AND "height_max_cm" <= 250);
