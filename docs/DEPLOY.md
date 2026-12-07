# Bandhanika Production Deployment Guide

Plain-language guide to hosting Bandhanika in production, estimated monthly costs in INR, SSL setup, and rollback steps.

---

## 1. Architecture Summary
Bandhanika has three pieces:
1. **Frontend (`client/`)**: Static React + Vite build (`client/dist`), served over HTTPS via CDN.
2. **Backend API + Socket.IO (`server/`)**: Node.js 22+ Express server (`server/dist/server.js`), handling REST APIs, real-time chat, and scheduled background jobs.
3. **Database & Private Storage**: Managed PostgreSQL 16–18 + private S3-compatible bucket (AWS S3 `ap-south-1` Mumbai or Cloudflare R2) for photos and verification selfies.

> **Important (D7):** In `NODE_ENV=production`, the server automatically **refuses to start** if any development mock (`mock` payment gateway, `manual_review` verification, `manual_stub` photo scanner, `console`/`mock` notifications, `local` storage without override, or `dev_` secrets) is left enabled.

---

## 2. Two Recommended Hosting Options (India-Focused)

### Option A: Managed PaaS (Simplest — Recommended for Launch)
- **Frontend:** Cloudflare Pages or Vercel (Free tier / ₹0 for starter traffic)
- **Backend API + WebSockets:** Render (Standard Web Service, Singapore/Mumbai) or Railway (~₹1,500–₹2,200/month)
- **PostgreSQL:** Neon, Supabase, or Render Managed Postgres (~₹1,300–₹2,100/month with daily automated backups)
- **Private Photo Storage:** Cloudflare R2 or AWS S3 `ap-south-1` Mumbai (~₹150–₹400/month for first 50 GB)
- **Estimated Total:** **~₹3,000 – ₹4,700 / month**

### Option B: Single Cloud VPS / AWS Lightsail (Best Value at Scale)
- **Server + Frontend (Nginx reverse proxy):** AWS Lightsail / DigitalOcean Bengaluru (4 GB RAM, 2 vCPU) (~₹1,700–₹2,000/month)
- **Managed PostgreSQL:** DigitalOcean Managed DB / AWS RDS `db.t4g.micro` (~₹1,300–₹1,800/month)
- **Private Photo Storage:** AWS S3 `ap-south-1` Mumbai (~₹150–₹400/month)
- **Estimated Total:** **~₹3,150 – ₹4,200 / month**

---

## 3. SSL/TLS, Domain & Reverse Proxy Setup
1. Point your domain (`bandhanika.com` and `api.bandhanika.com`) to your host or Cloudflare DNS.
2. Enable **Full (Strict)** SSL/TLS with automatic HTTPS redirect.
3. Set `CORS_ALLOWED_ORIGINS=https://bandhanika.com,https://www.bandhanika.com` on the backend.
4. Ensure your reverse proxy forwards `Upgrade` and `Connection` headers for `/socket.io/` so real-time chat works over `wss://`.
5. Keep `app.set('trust proxy', 1)` enabled (already set in `server/src/app.ts`) so secure cookies and rate limits work behind HTTPS proxies.

---

## 4. Required Environment Variables (Names Only)

### Frontend (Vercel)
No secrets are needed on Vercel! `client/vercel.json` rewrites `/api/*` to the backend URL (`https://bandhanika.onrender.com/api/:path*`), keeping all session cookies first-party on `https://bandhanika.vercel.app`.

### Backend (Render)
Set these in the Render Dashboard (**Environment** tab):

- **Core & Database:** `NODE_ENV=production`, `PORT=5000`, `DATABASE_URL` (pooled PostgreSQL URL in the **same region** as Render, e.g. Singapore or Mumbai)
- **Secrets (64-char random strings):** `SESSION_SECRET`, `CSRF_SECRET`, `FIELD_ENCRYPTION_KEY`, `PHOTO_SIGNING_SECRET`, `VERIFICATION_LINK_SIGNING_SECRET`
- **CORS & URLs:** `CORS_ALLOWED_ORIGINS=https://bandhanika.vercel.app`, `CLIENT_APP_URL=https://bandhanika.vercel.app`
- **Google OAuth:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI=https://bandhanika.vercel.app/api/auth/google/callback`, `GOOGLE_CALLBACK_URL=https://bandhanika.vercel.app/api/auth/google/callback`
- **Private Photo Storage (S3 / Supabase Storage / R2):** `STORAGE_PROVIDER=s3`, `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_FORCE_PATH_STYLE=true`, `PHOTO_SCANNER_PROVIDER=basic`
- **Email (SMTP):** `NOTIFICATION_PROVIDER=smtp`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
- **Safety & Profile Flags:** `ENABLE_DEV_LOGIN=false`, `DEMO_LOGIN_ENABLED=false` (turn OFF before real users join), `SHOW_DEMO_PROFILES_TO_REAL_USERS=false`, `REQUIRE_MANUAL_PROFILE_APPROVAL=false`, `VERIFICATION_PROVIDER=manual_review`
- **Admin Google OAuth & Demo Admin:** `ADMIN_ALLOWED_EMAILS` (comma-separated admin Gmail/Workspace addresses), `DEMO_SHARED_PASSWORD` (only when `DEMO_LOGIN_ENABLED=true`), `DEMO_ADMIN_PASSWORD` (only when `DEMO_LOGIN_ENABLED=true`)

## 5. First-Time Production Deploy Steps
1. Copy `.env.example` to `.env` (or enter variables in your hosting dashboard) and generate **unique 64-character random secrets** for `SESSION_SECRET`, `CSRF_SECRET`, `FIELD_ENCRYPTION_KEY`, `PHOTO_SIGNING_SECRET`, and `VERIFICATION_LINK_SIGNING_SECRET`.
2. Run database migrations:
   ```bash
   npm --workspace=server exec -- prisma migrate deploy
   ```
3. Create the initial Super Admin account (`npm run seed:admin` with `ADMIN_SEED_EMAIL` and a strong `ADMIN_SEED_PASSWORD`, then enable TOTP 2FA on first login). **Never** run `npm run seed:dev` in production.
4. Build and start:
   ```bash
   npm run build
   NODE_ENV=production node server/dist/server.js
   ```
5. Verify health check: `GET https://api.bandhanika.com/api/health` returns `{"status":"ok","database":"ok"}`.

---

## 5. Rollback Procedure
If a release introduces an error:
1. **Code rollback:** Re-deploy the previous Git tag / container image in Render/Railway (or `git checkout <previous-tag> && npm run build && pm2 restart bandhanika`).
2. **Database safety:** Prefer forward-only migrations. Never run `prisma migrate reset` on production. If a schema change must be reverted, take a snapshot first (`scripts/backup.ps1` or managed DB snapshot) and restore using `scripts/restore.ps1`.
