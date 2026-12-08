# Bandhanika Live Site Diagnosis

Plain-language summary of how the live website is wired today and why key features fail.

## 1. Where Each Part Runs Today
- **Frontend (`client/`):** Hosted on **Vercel** at `https://bandhanika.vercel.app`.
- **How the frontend reaches the API:** `client/vercel.json` rewrites every `/api/*` request to `https://bandhanika.onrender.com/api/*`. This keeps API calls on the same domain (`bandhanika.vercel.app`) so cookies are treated as first-party by Chrome, Safari, and Brave.
- **Backend API (`server/`):** Hosted on **Render** (`https://bandhanika.onrender.com`, behind Cloudflare).
- **Database:** Hosted PostgreSQL connected via `DATABASE_URL` on Render (`/api/health` reports `{"status":"ok","database":"ok"}`).
- **Photo storage:** Currently set to `LocalPrivateStorage` (`server/private-uploads/` on disk). `S3StorageStub` was an unimplemented placeholder.

## 2. Live Environment Status (Observed)
- `GET https://bandhanika.vercel.app/api/auth/config` returns `{"googleEnabled":true,"devLoginEnabled":false}`.
- `GET https://bandhanika.vercel.app/api/auth/google?...` redirects to Google OAuth with `redirect_uri=https://bandhanika.vercel.app/api/auth/google/callback`.
- **Warning:** The `bandhanika_google_oauth` cookie returned by the live backend did not include the `Secure` flag, which means `NODE_ENV` on Render is likely not set to `production` (because `NODE_ENV=production` previously crashed on startup!).

## 3. Why Things Fail on the Live Site
1. **Backend crashed in `NODE_ENV=production`:** `server/src/config/index.ts` refused to start in `production` for *every* possible value of `NOTIFICATION_PROVIDER` and `VERIFICATION_PROVIDER` (and `manual_stub` photo scanner).
2. **Photo uploads disappear or fail:** Render's local disk is wiped on every restart/redeploy, and `S3StorageStub` threw an error whenever `STORAGE_PROVIDER=s3` was enabled. *(Fixed in Part A: implemented `S3CompatibleStorage` for Cloudflare R2 / Supabase Storage / AWS S3.)*
3. **Matches & Search show grey boxes forever or `0 of 0`:**
   - Render free tier spins down after 15 minutes of inactivity, causing 30–50s cold starts; `client/src/services/api.ts` had no request timeout.
   - `MatchesPage` and `SearchPage` showed an error box without a **Retry** button on failure.
   - The hosted database has no active/seeded profiles (or profiles are stuck in `PENDING_APPROVAL` / `DRAFT`), so Search returns `Showing 0 of 0 active profiles`.
4. **"Enter Your Details" wizard does not save / buttons hidden:**
   - The right-side wizard drawer overflows the viewport height, hiding the bottom Back / Save draft / Next buttons.
   - An OTP verification step in Step 1 blocks progress, and saves/errors need clear server persistence. *(Fixed in Part C.)*
5. **Google Sign-In fails:**
   - The Google Cloud OAuth client must list `https://bandhanika.vercel.app` as an Authorized JavaScript origin and `https://bandhanika.vercel.app/api/auth/google/callback` as an Authorized redirect URI, and the OAuth consent screen must list your Gmail under **Test users** (while in Testing mode).
6. **Real-time chat:**
   - `server/src/server.ts` does not attach Socket.IO, and Vercel `/api/*` rewrites do not proxy WebSockets (`wss://`). Chat therefore needs a polling/SSE fallback over `/api/*` alongside Socket.IO. *(Built in Part F.)*
