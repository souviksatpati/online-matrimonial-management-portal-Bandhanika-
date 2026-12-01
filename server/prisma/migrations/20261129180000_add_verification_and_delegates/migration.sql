-- AlterTable
ALTER TABLE "interest_requests" ADD COLUMN     "response_actor_label" VARCHAR(80),
ADD COLUMN     "response_actor_user_id" TEXT;

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "family_assisted_label" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "search_profiles" ADD COLUMN     "family_assisted_label" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "pending_mobile" VARCHAR(20);

-- CreateTable
CREATE TABLE "verification_requests" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "level" INTEGER NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "provider" VARCHAR(40) NOT NULL,
    "provider_reference" VARCHAR(100),
    "document_type" VARCHAR(40),
    "match_result" VARCHAR(30),
    "storage_key" VARCHAR(255),
    "file_expires_at" TIMESTAMPTZ(6),
    "file_purged_at" TIMESTAMPTZ(6),
    "decision_reason" VARCHAR(500),
    "appealed_at" TIMESTAMPTZ(6),
    "appeal_text" VARCHAR(1000),
    "decided_at" TIMESTAMPTZ(6),
    "verified_at" TIMESTAMPTZ(6),
    "expires_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "verification_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "profile_delegates" (
    "id" TEXT NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "delegate_user_id" TEXT NOT NULL,
    "relationship" VARCHAR(40) NOT NULL,
    "scopes" JSONB NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'PENDING_OWNER_CONSENT',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "consented_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profile_delegates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "delegate_consent_events" (
    "id" TEXT NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "delegate_id" TEXT,
    "actor_user_id" TEXT NOT NULL,
    "event_type" VARCHAR(40) NOT NULL,
    "scopes" JSONB,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "delegate_consent_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "verification_requests_user_id_level_status_idx" ON "verification_requests"("user_id", "level", "status");

-- CreateIndex
CREATE INDEX "verification_requests_status_created_at_idx" ON "verification_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "verification_requests_file_expires_at_idx" ON "verification_requests"("file_expires_at");

-- CreateIndex
CREATE INDEX "profile_delegates_owner_user_id_status_idx" ON "profile_delegates"("owner_user_id", "status");

-- CreateIndex
CREATE INDEX "profile_delegates_delegate_user_id_status_idx" ON "profile_delegates"("delegate_user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "profile_delegates_owner_user_id_delegate_user_id_key" ON "profile_delegates"("owner_user_id", "delegate_user_id");

-- CreateIndex
CREATE INDEX "delegate_consent_events_owner_user_id_created_at_idx" ON "delegate_consent_events"("owner_user_id", "created_at");

-- CreateIndex
CREATE INDEX "delegate_consent_events_delegate_id_created_at_idx" ON "delegate_consent_events"("delegate_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "users_pending_mobile_key" ON "users"("pending_mobile");

-- AddForeignKey
ALTER TABLE "interest_requests" ADD CONSTRAINT "interest_requests_response_actor_user_id_fkey" FOREIGN KEY ("response_actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_requests" ADD CONSTRAINT "verification_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_delegates" ADD CONSTRAINT "profile_delegates_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_delegates" ADD CONSTRAINT "profile_delegates_delegate_user_id_fkey" FOREIGN KEY ("delegate_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delegate_consent_events" ADD CONSTRAINT "delegate_consent_events_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delegate_consent_events" ADD CONSTRAINT "delegate_consent_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delegate_consent_events" ADD CONSTRAINT "delegate_consent_events_delegate_id_fkey" FOREIGN KEY ("delegate_id") REFERENCES "profile_delegates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
