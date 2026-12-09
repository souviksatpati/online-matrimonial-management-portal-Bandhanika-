# Bandhanika Production Deployment Guide

Plain-language guide to hosting Bandhanika in production, including exact environment variable **names** (never put real secrets in code or docs).

---

## 1. Architecture Summary
1. **Frontend (`client/`):** Static React + Vite build on **Vercel** (`https://bandhanika.vercel.app`). `client/vercel.json` rewrites `/api/:path*` to your always-on backend so session cookies are **first-party** (works in Chrome, Safari, and Brave).
2. **Backend API (`server/`):** Always-on Node.js 22+ Express server on **Render** or **Railway** (same region as your database, e.g. Singapore `ap-southeast-1` or Mumbai `ap-south-1`).
3. **Database:** Managed PostgreSQL (**Neon** or **Supabase**) in the **same region** as the backend, using a **pooled** connection string for `DATABASE_URL`.
4. **Private Photo Storage:** **Cloudflare R2** (10 GB free/month, zero egress fee) or **Supabase Storage (S3 mode)** behind `STORAGE_PROVIDER=s3`.

---

## 2. Exact Environment Variable NAMES

### A. Frontend (Vercel Dashboard → Project → Settings → Environment Variables)
- `VITE_APP_NAME` (optional, e.g. `Bandhanika`)
> Note: Because `client/vercel.json` rewrites `/api/:path*` directly to your backend URL, the frontend uses relative `/api` calls and does not need `VITE_API_URL`. If you change your backend URL, update `destination` in `client/vercel.json`.

### B. Backend (Render / Railway Dashboard → Environment)
**Core & Database:**
- `NODE_ENV` (`production`)
- `PORT` (`5000` or host default)
- `DATABASE_URL` (pooled PostgreSQL connection string)
- `DIRECT_URL` (optional direct PostgreSQL connection string for Prisma migrations)
- `CLIENT_APP_URL` (`https://bandhanika.vercel.app`)
- `CORS_ALLOWED_ORIGINS` (`https://bandhanika.vercel.app`)

**Security Secrets (generate 64-char random strings; never reuse dev secrets):**
- `SESSION_SECRET`
- `CSRF_SECRET`
- `FIELD_ENCRYPTION_KEY`
- `PHOTO_SIGNING_SECRET`
- `VERIFICATION_LINK_SIGNING_SECRET`

**Google OAuth 2.0:**
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI` (`https://bandhanika.vercel.app/api/auth/google/callback`)
- `GOOGLE_CALLBACK_URL` (`https://bandhanika.vercel.app/api/auth/google/callback`)

**Private Photo Storage (S3 / Cloudflare R2 / Supabase Storage):**
- `STORAGE_PROVIDER` (`s3`)
- `S3_BUCKET`
- `S3_REGION` (`auto` for Cloudflare R2, or your Supabase/AWS region e.g. `ap-south-1`)
- `S3_ENDPOINT` (e.g. `https://<account-id>.r2.cloudflarestorage.com` for R2, or `https://<project>.supabase.co/storage/v1/s3` for Supabase)
- `S3_ACCESS_KEY_ID`
- `S3_SECRET_ACCESS_KEY`
- `PHOTO_SCANNER_PROVIDER` (`sharp_local` or `external`)
- `AUTO_APPROVE_PHOTOS` (`true` for initial testing, `false` before real launch)

**Email / Notifications & Verification:**
- `NOTIFICATION_PROVIDER` (`smtp`)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `VERIFICATION_PROVIDER` (`manual_review`)
- `ALLOW_MANUAL_VERIFICATION_IN_PROD` (`true`)

**Demo & Admin Portal (Part B):**
- `DEMO_LOGIN_ENABLED` (`true` for testing; **set `false` before real users join**)
- `DEMO_SHARED_PASSWORD` (shared password for demo applicant accounts)
- `SHOW_DEMO_PROFILES_TO_REAL_USERS` (`false`)
- `ADMIN_ALLOWED_EMAILS` (comma-separated Google emails allowed into `/admin`)
- `DEMO_ADMIN_PASSWORD` (password for the demo Super Admin account when `DEMO_LOGIN_ENABLED=true`)

**Policy Flags:**
- `REQUIRE_MANUAL_PROFILE_APPROVAL` (`false` for instant ACTIVE publishing, `true` when moderation team is ready)
- `MARRIAGE_AGE_MALE_RESTRICTION` (`false`)
- `ENABLE_DEV_LOGIN` (`false` — legacy flag, must remain `false` in production)

---

## 3. First-Time & Update Deploy Steps
1. Run database migrations against your hosted DB (only when you are ready):
   ```bash
   npm --workspace=server exec -- prisma migrate deploy
   ```
2. Build & start commands on Render/Railway:
   - **Build:** `npm ci && npm --workspace=server run prisma:generate && npm --workspace=server run build`
   - **Start:** `node server/dist/server.js`
3. Verify `GET https://bandhanika.vercel.app/api/health` returns `{"status":"ok","database":"connected"}`.

## 4. Feature & Moderation Env Defaults (Part F)
Because the CMS & Settings UI was removed, these defaults are controlled cleanly via environment variables:
- `REQUIRE_MANUAL_PROFILE_APPROVAL=false` (profiles become `ACTIVE` immediately on "Save & Publish")
- `AUTO_APPROVE_PHOTOS=true` (uploaded photos appear immediately; set `false` before public launch if manual review is desired)
- `DEMO_LOGIN_ENABLED=true` (set `false` before real users join)
- `SHOW_DEMO_PROFILES_TO_REAL_USERS=true`

## 5. Keep Backend & Database Warm (Free 5-Minute Pinger, Part G)
Render free tier sleeps after 15 minutes of inactivity. To prevent 30–50s cold starts without any secret:
1. Go to [uptimerobot.com](https://uptimerobot.com) (or [cron-job.org](https://cron-job.org)) and create a free account.
2. Click **Add New Monitor** -> **HTTP(s)**.
3. **Friendly Name:** `Bandhanika Keep-Warm`
4. **URL (or IP):** `https://bandhanika.vercel.app/api/health`
5. **Monitoring Interval:** `5 minutes` -> Click **Create Monitor**.
   (Each ping runs `SELECT 1` on Neon PostgreSQL, keeping both Render and Neon warm.)
