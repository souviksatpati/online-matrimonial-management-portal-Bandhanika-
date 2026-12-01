-- AlterTable
ALTER TABLE "notification_preferences" ADD COLUMN     "digest_frequency" VARCHAR(20) NOT NULL DEFAULT 'instant',
ADD COLUMN     "email_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "marketing_consent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "message_received" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "new_recommendation" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "quiet_hours_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "quiet_hours_end" VARCHAR(10),
ADD COLUMN     "quiet_hours_start" VARCHAR(10),
ADD COLUMN     "security_alerts" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "sms_enabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "unsubscribe_token" VARCHAR(64),
ADD COLUMN     "whatsapp_enabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "privacy_settings" ADD COLUMN     "first_message_control" VARCHAR(30) NOT NULL DEFAULT 'either',
ADD COLUMN     "pause_interests" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "profile_visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
ADD COLUMN     "show_last_seen" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "show_online_status" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "who_can_send_interests" VARCHAR(30) NOT NULL DEFAULT 'all';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "inactivity_hidden_at" TIMESTAMPTZ(6),
ADD COLUMN     "last_active_at" TIMESTAMPTZ(6),
ADD COLUMN     "matched_at" TIMESTAMPTZ(6),
ADD COLUMN     "matched_outcome" VARCHAR(30),
ADD COLUMN     "success_story_consent" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "success_story_consent_at" TIMESTAMPTZ(6),
ADD COLUMN     "totp_enabled" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "totp_secret" VARCHAR(100);

-- CreateTable
CREATE TABLE "notification_delivery_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "channel" VARCHAR(20) NOT NULL,
    "event_type" VARCHAR(50) NOT NULL,
    "recipient_masked" VARCHAR(100) NOT NULL,
    "status" VARCHAR(30) NOT NULL,
    "failure_reason" VARCHAR(255),
    "sent_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_delivery_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "data_deletion_requests" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    "reason" VARCHAR(500),
    "grace_period_expires_at" TIMESTAMPTZ(6) NOT NULL,
    "cancelled_at" TIMESTAMPTZ(6),
    "purged_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "data_deletion_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account_recovery_requests" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "recovery_type" VARCHAR(40) NOT NULL,
    "old_value_masked" VARCHAR(100) NOT NULL,
    "new_value" VARCHAR(254) NOT NULL,
    "token_hash" VARCHAR(128) NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'COOLING_OFF',
    "cooling_off_expires_at" TIMESTAMPTZ(6) NOT NULL,
    "completed_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_recovery_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "notification_delivery_logs_user_id_sent_at_idx" ON "notification_delivery_logs"("user_id", "sent_at");

-- CreateIndex
CREATE INDEX "notification_delivery_logs_channel_status_idx" ON "notification_delivery_logs"("channel", "status");

-- CreateIndex
CREATE INDEX "data_deletion_requests_user_id_status_idx" ON "data_deletion_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "data_deletion_requests_status_grace_period_expires_at_idx" ON "data_deletion_requests"("status", "grace_period_expires_at");

-- CreateIndex
CREATE INDEX "account_recovery_requests_user_id_status_idx" ON "account_recovery_requests"("user_id", "status");

-- CreateIndex
CREATE INDEX "account_recovery_requests_status_cooling_off_expires_at_idx" ON "account_recovery_requests"("status", "cooling_off_expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_unsubscribe_token_key" ON "notification_preferences"("unsubscribe_token");

-- AddForeignKey
ALTER TABLE "notification_delivery_logs" ADD CONSTRAINT "notification_delivery_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "data_deletion_requests" ADD CONSTRAINT "data_deletion_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account_recovery_requests" ADD CONSTRAINT "account_recovery_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
