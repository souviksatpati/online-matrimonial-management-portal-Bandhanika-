# Bandhanika Authentication Audit & Fix Report (Part B)

## 1. Root Causes of the "Not Authorised" / Re-Login Bug
1. **Email/Password Payload Mismatch (`SignInCard.tsx` vs `LoginSchema`):**
   - `SignInCard.tsx` sent `{ email, password }` to `POST /api/auth/login`, whereas `LoginSchema` (`auth.schema.ts`) required `{ identifier, password }`. Every returning member attempting email/password sign-in received `400/401` validation failure.
2. **Google-Only Accounts Had Random Unguessable Passwords (`googleOAuth.service.ts`):**
   - New Google users received a random 32-byte secret hashed in `password_hash` with no `has_password` flag and no UI to set a backup password. Trying email/password login returned a generic error instead of guiding them to sign in with Google and set a password in Account settings.
3. **Consent Checkboxes Blocked Returning Users on Every Sign-In:**
   - Both `/login` and `/api/auth/google` required ticking Terms and Privacy checkboxes on every sign-in, even for returning accounts that already had recorded consents.
4. **Non-401 Errors Logged Users Out (`AuthContext.tsx`):**
   - Any transient timeout, 502/503 cold start, or network error in `checkAuth()` cleared `user` to `null` and redirected users to `/login`.
5. **Generic 500 Message on `/login` (`errorHandler.ts` + `LoginPage.tsx`):**
   - Any unhandled backend 500 (e.g. schema/env mismatch during deploy) returned `"An unexpected error occurred. Please try again later."` from `errorHandler.ts`, and `LoginPage.tsx` did not redirect already-signed-in visitors to `/dashboard`.
   - Fixed `errorHandler.ts` to return specific friendly messages (never `"An unexpected error occurred..."`), redirected signed-in visitors on `/login` to `/dashboard`, and verified `/login` loads with 0 errors for signed-out visitors.

## 2. Fixes Implemented
1. **Fixed `POST /api/auth/login` payload (`SignInCard.tsx`):** Sends `{ identifier, password }`, trimmed and case-insensitive on the server.
2. **Added `has_password` + Case-Insensitive Unique Email Index (`20261212000000_add_has_password_and_email_ci_index`):**
   - Zero duplicate emails found in hosted Neon DB (`20` users checked; backup `backups/backup_before_part_b_auth_20261212.json`).
   - Added `CREATE UNIQUE INDEX "users_email_lower_key" ON "users" (LOWER(TRIM("email")))`.
   - Trying email+password on a Google-only account returns: *"This account uses Google sign-in. Sign in with Google, then set a password in Account settings."*
3. **Optional Backup Password Creation:**
   - Added `POST /api/auth/set-password` (min 8 characters, Argon2id).
   - Added an optional, skippable `"Create a backup password"` prompt on `/dashboard?setupPassword=1` after first Google sign-up, plus `"Set / Change Sign-In Password"` in `/account`.
4. **One-Time Consent Flow:**
   - Returning Google, Email+Password, and Demo users go straight in without re-ticking consent checkboxes.
   - Brand-new Google users are directed to a one-time `"Welcome to Bandhanika"` consent screen (`/login?welcome=google`) backed by a signed short-lived cookie before the account and `user_consents` rows are created.
