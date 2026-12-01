-- CreateTable
CREATE TABLE "profile_photos" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "storage_key" VARCHAR(255) NOT NULL,
    "thumbnail_key" VARCHAR(255) NOT NULL,
    "mime_type" VARCHAR(40) NOT NULL DEFAULT 'image/webp',
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "file_size_bytes" INTEGER NOT NULL,
    "is_main" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "visibility" VARCHAR(20) NOT NULL DEFAULT 'everyone',
    "is_blurred" BOOLEAN NOT NULL DEFAULT false,
    "status" VARCHAR(30) NOT NULL DEFAULT 'pending_scan',
    "scan_note" VARCHAR(255),
    "rights_confirmed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "profile_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_hashes" (
    "id" TEXT NOT NULL,
    "photo_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "phash" VARCHAR(64) NOT NULL,
    "duplicate_flagged" BOOLEAN NOT NULL DEFAULT false,
    "matched_photo_id" VARCHAR(100),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photo_hashes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_access_requests" (
    "id" TEXT NOT NULL,
    "requester_id" TEXT NOT NULL,
    "owner_id" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    "decided_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "photo_access_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "photo_access_logs" (
    "id" TEXT NOT NULL,
    "photo_id" VARCHAR(100),
    "owner_id" VARCHAR(100) NOT NULL,
    "actor_id" VARCHAR(100) NOT NULL,
    "event_type" VARCHAR(40) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "photo_access_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "profile_photos_user_id_display_order_idx" ON "profile_photos"("user_id", "display_order");

-- CreateIndex
CREATE INDEX "profile_photos_status_idx" ON "profile_photos"("status");

-- CreateIndex
CREATE UNIQUE INDEX "photo_hashes_photo_id_key" ON "photo_hashes"("photo_id");

-- CreateIndex
CREATE INDEX "photo_hashes_phash_idx" ON "photo_hashes"("phash");

-- CreateIndex
CREATE INDEX "photo_hashes_user_id_idx" ON "photo_hashes"("user_id");

-- CreateIndex
CREATE INDEX "photo_access_requests_owner_id_status_idx" ON "photo_access_requests"("owner_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "photo_access_requests_requester_id_owner_id_key" ON "photo_access_requests"("requester_id", "owner_id");

-- CreateIndex
CREATE INDEX "photo_access_logs_owner_id_idx" ON "photo_access_logs"("owner_id");

-- CreateIndex
CREATE INDEX "photo_access_logs_actor_id_idx" ON "photo_access_logs"("actor_id");

-- AddForeignKey
ALTER TABLE "profile_photos" ADD CONSTRAINT "profile_photos_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_hashes" ADD CONSTRAINT "photo_hashes_photo_id_fkey" FOREIGN KEY ("photo_id") REFERENCES "profile_photos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_hashes" ADD CONSTRAINT "photo_hashes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_access_requests" ADD CONSTRAINT "photo_access_requests_requester_id_fkey" FOREIGN KEY ("requester_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "photo_access_requests" ADD CONSTRAINT "photo_access_requests_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
