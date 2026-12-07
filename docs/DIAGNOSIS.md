# Bandhanika Live Site Diagnosis

**Live URL:** https://bandhanika.vercel.app  
**Date:** December 2026

---

## 1. Where Each Part Runs Right Now

| Layer | Current Setup | Notes |
| --- | --- | --- |
| **Frontend (`client/`)** | **Vercel** (`https://bandhanika.vercel.app`) | Static React + Vite app. `client/vercel.json` rewrites `/api/:path*` to `https://bandhanika.onrender.com/api/:path*` so API calls are first-party (same site). |
| **Backend API (`server/`)** | **Render** (`https://bandhanika.onrender.com`) | Express + TypeScript + Prisma. Free tier sleeps after 15 minutes of inactivity (causing 30–60s cold starts). |
| **Database** | **Neon PostgreSQL** (`us-east-2`, Ohio, USA) | Pooled Neon endpoint (`ep-cold-butterfly-be9g57h8-pooler.c-9.us-east-2.aws.neon.tech`). High latency if Render is in Singapore/Mumbai; `TEST_DATABASE_URL` is unset so tests must not touch it. |
| **Photo Storage** | **Local disk only** (`private-uploads/`) | `S3StorageStub` was only a placeholder. On Render, local disk is wiped on every restart/redeploy, and production mode refuses local storage by default. |

---

## 2. Why Each Feature Fails on the Live Site

1. **Backend fails to start or returns 502 / hangs in production (`server/src/config/index.ts`):**
   - `config/index.ts` had strict startup checks that called `process.exit(1)` in `NODE_ENV=production` for `VERIFICATION_PROVIDER=manual_review` (and `licensed_vendor` also exited!), `NOTIFICATION_PROVIDER` (all 4 options were treated as mocks and exited), `PHOTO_SCANNER_PROVIDER=manual_stub`, and `STORAGE_PROVIDER=local`.
   - Because the backend could not boot cleanly in production (or was sleeping/unreachable on Render), every `/api/*` request from Vercel failed or timed out.

2. **Matches & Search show grey loading boxes forever and "Showing 0 of 0 active profiles":**
   - `client/src/services/api.ts` had **no request timeout**, so when the backend hung or cold-started, the loading skeleton (`animate-pulse` grey boxes) stayed on screen.
   - `MatchesPage.tsx` and `SearchPage.tsx` showed error text without a **Retry** button, and `SearchPage.tsx` displayed `Showing 0 of 0 active profiles` even while loading or when an error occurred.
   - If the hosted database has no active profiles (or migrations/seeds were not run), Search returns `0 of 0`.

3. **Enter Your Details form does not save:**
   - All `/api/profile/*` calls go through the same backend API; when the backend is down or the user is not signed in with a valid first-party session cookie, saving fails. (Full wizard layout, autosave, and database persistence fixes are in **Part C**.)

4. **Photo upload does not work:**
   - `server/src/modules/photos/localPrivateStorage.ts` only implemented `LocalPrivateStorage` and threw an error for `S3StorageStub`. A real S3-compatible private bucket (Supabase Storage S3 or Cloudflare R2) is required for hosted deployments.

5. **Google Sign-In fails:**
   - Requires `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI=https://bandhanika.vercel.app/api/auth/google/callback`, `GOOGLE_CALLBACK_URL=https://bandhanika.vercel.app/api/auth/google/callback`, `CLIENT_APP_URL=https://bandhanika.vercel.app`, and `CORS_ALLOWED_ORIGINS=https://bandhanika.vercel.app` on the backend.
   - Google Cloud Console must also have `https://bandhanika.vercel.app` as an Authorized JavaScript Origin, `https://bandhanika.vercel.app/api/auth/google/callback` as an Authorized Redirect URI, and your Gmail added under Test Users (or the app published).

6. **Real-time Chat:**
   - `server/src/server.ts` does not yet attach Socket.IO, and Vercel's rewrite proxy does not proxy WebSockets (`wss://`) to Render. Using **polling (every 3–5s)** as an automatic fallback ensures chat and notifications work reliably through `/api/*` on Vercel + Render.

---

## 3. Infrastructure Fixes Applied in Part A

1. **Same-site cookies & CORS:** Kept Vercel's `/api/:path*` rewrite to Render so cookies (`HttpOnly`, `Secure`, `SameSite=Lax`) are first-party on `https://bandhanika.vercel.app` (works in Safari and Brave).
2. **Production config (`server/src/config/index.ts`):** Added S3 environment variables (`S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`), added `smtp` notification provider and `basic` photo scanner / `manual_review` support so production can boot cleanly while still blocking `mock`/`dev_` secrets and `ENABLE_DEV_LOGIN=true`.
3. **Real S3-compatible private storage (`server/src/modules/photos/s3Storage.ts`):** Implemented `S3PrivateStorage` using `@aws-sdk/client-s3` (supports Supabase Storage S3, Cloudflare R2, and AWS S3) while keeping `LocalPrivateStorage` for local development.
4. **Frontend resilience (`api.ts`, `MatchesPage.tsx`, `SearchPage.tsx`):** Added a 15-second API timeout and clear error states with a **Retry** button instead of endless grey boxes.
