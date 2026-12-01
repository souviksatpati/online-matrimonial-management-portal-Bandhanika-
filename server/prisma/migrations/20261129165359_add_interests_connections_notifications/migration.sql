-- CreateTable
CREATE TABLE "interest_requests" (
    "id" TEXT NOT NULL,
    "sender_id" TEXT NOT NULL,
    "recipient_id" TEXT NOT NULL,
    "pair_key" VARCHAR(80) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "note" VARCHAR(200),
    "quiet_decline" BOOLEAN NOT NULL DEFAULT false,
    "day7_reminder_sent" BOOLEAN NOT NULL DEFAULT false,
    "expiry_reminder_sent" BOOLEAN NOT NULL DEFAULT false,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "cooldown_until" TIMESTAMPTZ(6),
    "responded_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "interest_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connections" (
    "id" TEXT NOT NULL,
    "user_a" TEXT NOT NULL,
    "user_b" TEXT NOT NULL,
    "interest_id" TEXT,
    "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    "first_message_rule" VARCHAR(30) NOT NULL DEFAULT 'either',
    "ended_by" TEXT,
    "ended_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "connections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "connection_history" (
    "id" TEXT NOT NULL,
    "connection_id" TEXT NOT NULL,
    "event_type" VARCHAR(40) NOT NULL,
    "actor_id" TEXT,
    "note" VARCHAR(250),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "connection_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_share_requests" (
    "id" TEXT NOT NULL,
    "connection_id" TEXT NOT NULL,
    "requester_id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "field_type" VARCHAR(20) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "expires_at" TIMESTAMPTZ(6),
    "decided_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "contact_share_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "contact_share_logs" (
    "id" TEXT NOT NULL,
    "connection_id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "field_type" VARCHAR(20) NOT NULL,
    "event_type" VARCHAR(30) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_share_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "event_type" VARCHAR(50) NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "body" VARCHAR(250) NOT NULL,
    "link_url" VARCHAR(150),
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_preferences" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "interest_received" BOOLEAN NOT NULL DEFAULT true,
    "interest_accepted" BOOLEAN NOT NULL DEFAULT true,
    "interest_declined" BOOLEAN NOT NULL DEFAULT true,
    "interest_expiring" BOOLEAN NOT NULL DEFAULT true,
    "connection_ended" BOOLEAN NOT NULL DEFAULT true,
    "contact_share_request" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "notification_preferences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entitlements" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "plan_code" VARCHAR(30) NOT NULL DEFAULT 'FREE',
    "daily_interest_limit" INTEGER NOT NULL DEFAULT 20,
    "pending_interest_limit" INTEGER NOT NULL DEFAULT 100,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "entitlements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "interest_requests_sender_id_status_idx" ON "interest_requests"("sender_id", "status");

-- CreateIndex
CREATE INDEX "interest_requests_recipient_id_status_idx" ON "interest_requests"("recipient_id", "status");

-- CreateIndex
CREATE INDEX "interest_requests_pair_key_status_idx" ON "interest_requests"("pair_key", "status");

-- CreateIndex
CREATE INDEX "interest_requests_status_expires_at_idx" ON "interest_requests"("status", "expires_at");

-- CreateIndex
CREATE INDEX "connections_user_a_status_idx" ON "connections"("user_a", "status");

-- CreateIndex
CREATE INDEX "connections_user_b_status_idx" ON "connections"("user_b", "status");

-- CreateIndex
CREATE UNIQUE INDEX "connections_user_a_user_b_key" ON "connections"("user_a", "user_b");

-- CreateIndex
CREATE INDEX "connection_history_connection_id_idx" ON "connection_history"("connection_id");

-- CreateIndex
CREATE INDEX "contact_share_requests_owner_id_status_idx" ON "contact_share_requests"("owner_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "contact_share_requests_connection_id_requester_id_field_typ_key" ON "contact_share_requests"("connection_id", "requester_id", "field_type");

-- CreateIndex
CREATE INDEX "contact_share_logs_connection_id_idx" ON "contact_share_logs"("connection_id");

-- CreateIndex
CREATE INDEX "notifications_user_id_is_read_created_at_idx" ON "notifications"("user_id", "is_read", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "notification_preferences_user_id_key" ON "notification_preferences"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "entitlements_user_id_key" ON "entitlements"("user_id");

-- AddForeignKey
ALTER TABLE "interest_requests" ADD CONSTRAINT "interest_requests_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interest_requests" ADD CONSTRAINT "interest_requests_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connections" ADD CONSTRAINT "connections_user_a_fkey" FOREIGN KEY ("user_a") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connections" ADD CONSTRAINT "connections_user_b_fkey" FOREIGN KEY ("user_b") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "connection_history" ADD CONSTRAINT "connection_history_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contact_share_requests" ADD CONSTRAINT "contact_share_requests_connection_id_fkey" FOREIGN KEY ("connection_id") REFERENCES "connections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_preferences" ADD CONSTRAINT "notification_preferences_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entitlements" ADD CONSTRAINT "entitlements_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Unique partial index to prevent simultaneous duplicate pending interests on the same pair (PRD §8.6)
CREATE UNIQUE INDEX "uq_interest_pending_pair" ON "interest_requests" ("pair_key") WHERE "status" = 'PENDING';

-- Canonical pair ordering check constraint on connections (PRD §14.6)
ALTER TABLE "connections"
  ADD CONSTRAINT "chk_connections_canonical_pair" CHECK ("user_a" < "user_b");
