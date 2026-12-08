# Bandhanika Full Data Connection Report

**Audit Date:** 2026-12-08  
**Live Frontend:** `https://bandhanika.vercel.app`  
**Live Backend API:** `https://bandhanika.onrender.com` (proxied via `https://bandhanika.vercel.app/api/*`)  
**Hosted Database:** Neon PostgreSQL (`ep-cold-butterfly-be9g57h8-pooler.c-9.us-east-2.aws.neon.tech`, pooled connection, `us-east-2`)

---

## Phase 1: Read-Only Audit (Before Phase 2 Fixes)

| # | Link / Check | Status | Evidence (Secrets Masked) |
|---|---|---|---|
| 1 | **MAP (Where each part runs)** | **PASS (needs deploy)** | **Frontend:** Vercel (`https://bandhanika.vercel.app`) & local Vite (`http://localhost:5174`). **Backend API:** Render (`https://bandhanika.onrender.com`) & local Express (`http://localhost:5000`). **Database:** Hosted Neon PostgreSQL (`****@ep-cold-butterfly-be9g57h8-pooler.c-9.us-east-2.aws.neon.tech/neondb`). **Photo storage:** `LocalPrivateStorage` in dev (`server/private-uploads`), `S3CompatibleStorage` implemented in code for production (`STORAGE_PROVIDER=s3`). Note: A live site on Vercel/Render can never reach a laptop's `localhost` database — both local and live must use a hosted DB for shared state. |
| 2 | **FRONTEND → API** | **FAIL (live outdated / cold start)** | `client/vercel.json` rewrites `/api/:path*` to `https://bandhanika.onrender.com/api/:path*` (same-site cookies). Probing `https://bandhanika.vercel.app/api/health` timed out at 10s due to Render free-tier cold start, then succeeded at 45s (`200 {"status":"ok","service":"bandhanika-api","database":"ok"}`). `GET https://bandhanika.vercel.app/api/auth/config` returned `{"googleEnabled":true,"devLoginEnabled":false}` (proving live Render still runs the OLD build without `demoLoginEnabled` or `/api/health/full`). |
| 3 | **API → DATABASE & Mock/Fallback Check** | **FAIL (fallback exists)** | `server/src/services/prisma.ts` and `server/src/services/devDb.ts` still contain `dev-db.json` fallback logic that activates in non-production if PostgreSQL disconnects. In `client/src/`, `MockProfileService` is already removed from non-test code paths. |
| 4 | **MIGRATIONS (Schema)** | **PASS** | `npx --workspace=server prisma migrate status` on Neon (`ep-cold-butterfly-be9g57h8-pooler.c-9.us-east-2.aws.neon.tech`): `13 migrations found in prisma/migrations — Database schema is up to date!`. All tables from `prisma/schema.prisma` (`users`, `profiles`, `personal_details`, `education_details`, `career_details`, `family_details`, `user_addresses`, `partner_preferences`, `profile_photos`, `interests`, `connections`, `conversations`, `messages`, `notifications`, `account_sessions`, `user_consents`, `search_profiles`, etc.) exist. |
| 5 | **DATA (Row counts)** | **PASS (Neon DB)** | Row counts on Neon PostgreSQL: `users=27`, `profiles=10` (`activeProfiles=10`), `personalDetails=10`, `educationDetails=10`, `careerDetails=10`, `familyDetails=10`, `userAddresses=10`, `partnerPreferences=10`, `profilePhotos=11`, `searchProfiles=10`, `adminUsers=1`, `sessions=47`, `consentRecords=36`, `interests=0`, `connections=0`, `conversations=0`, `messages=0`, `notifications=0`. |
| 6 | **SAVE PATH** | **PASS (locally)** | `npm run db:check-profile -- aditi.kulkarni.demo@example.com` confirmed rows in all 11 profile tables (`profiles status=ACTIVE, completeness=95%`, `search_profiles status=ACTIVE`). Live `bandhanika.vercel.app` still runs the old build before the `saveDraft` parallelization fix. |
| 7 | **VISIBILITY PATH (Matches & Search)** | **FAIL (live)** | Locally, 10 `ACTIVE` demo profiles exist in `search_profiles` and appear in Matches/Search. On live `https://bandhanika.vercel.app/api/discovery/search`, the endpoint returned `404 Not Found` because the live Render service is running an older deployment before `/api/discovery/*` and `/api/matches` were deployed. |
| 8 | **INTEREST PATH** | **PASS (code ready; 0 rows in DB)** | Interest, connection, contact-share, and chat endpoints exist in `server/src/modules/` and pass unit tests; Neon DB currently has `interests=0`, `connections=0`, `messages=0` (tested in Phase 5 & 8). |
| 9 | **PHOTOS** | **FAIL (live env)** | `S3CompatibleStorage` (`server/src/modules/photos/s3Storage.ts`) with 3 WebP sizes + blur placeholder is implemented locally, and `11` photo rows exist in Neon. However, Render/Vercel still need `STORAGE_PROVIDER=s3` + R2/S3 bucket env vars + redeploy so live uploads persist off-disk. |
| 10 | **AUTH (Google + Demo + Admin)** | **FAIL (live outdated)** | Locally, Google OAuth, email/password, demo-credentials login (`DEMO_LOGIN_ENABLED=true`), and Admin login (`souvik`) are built and working. Live `https://bandhanika.vercel.app/api/auth/config` still returns old `devLoginEnabled: false`, and Vercel/Render CLI are logged out (`vercel whoami` -> `Logged out`). |

### Root Causes Ranked (Plain Language)
1. **Live site is running an older deployment:** Both `https://bandhanika.vercel.app` (Vercel) and `https://bandhanika.onrender.com` (Render) are still serving the old code from before our fixes, so new endpoints (`/api/discovery/search`, `/api/health/full`, demo login, updated landing page & wizard) return 404 or old responses.
2. **Render free-tier cold starts:** When idle for 15+ minutes, Render takes >10–40 seconds to wake up, causing initial browser requests from Vercel to time out.
3. **Fallback file database (`dev-db.json`) still present:** `server/src/services/prisma.ts` still has a `dev-db.json` fallback instead of failing fast with a clear error when `DATABASE_URL` is missing or unreachable.
4. **Live photo storage not yet wired to S3/R2:** Render cannot keep uploaded files on its local disk across restarts; `STORAGE_PROVIDER=s3` and bucket keys must be set in the Render dashboard.
