# Bandhanika Speed, Loading, and Login Tasks

## Priority
SPEED FIRST. Every page must feel instant. Loading screens must be rare. Nobody should be asked to sign in again unnecessarily.

## PART A: MEASURE FIRST (write docs/PERFORMANCE.md)
1. Find out where each piece runs (frontend host, API host, database, photo storage) and in which region (users are in Kolkata, India).
2. Measure with real numbers: (a) cold start after 15 min idle, (b) warm p50 and p95 for session check, login, matches, search, profile page, notifications, messages list, photos; (c) Lighthouse mobile & desktop for `/`, `/dashboard`, `/matches`, `/search`; (d) request waterfall for `/dashboard` and `/matches`.
3. List top 10 causes of slowness and "too many loading screens", ranked, with evidence.

## PART B: FIX THE LOGIN BUG
1. Reproduce with fresh accounts and write `docs/AUTH_REPORT.md`: (a) new account through Google, sign out, Google again; (b) same account with email & password; (c) demo account with email & password.
2. Every real member can sign in again after signing out with the SAME account and data (no duplicates). Unique case-insensitive constraint on email.
3. Optional, skippable password creation after first Google sign-in + Account > Security > Set or change password (min 8 chars, Argon2id). `/login` offers "Continue with Google" and "Sign in with email and password". Friendly message if a Google-only account tries email+password without a password set.
4. Generic error messages, rate limiting + temporary lockout, constant-time comparison, new session id on every login, never log passwords. Demo login behind `DEMO_LOGIN_ENABLED`.
5. Only a NEW account must give consent (Terms & Privacy/DPDP notice). Returning members go straight in.

## PART C: STAY SIGNED IN
1. One `HttpOnly`, `Secure`, `SameSite=Lax` cookie, 30-day sliding expiry, 30s in-memory session cache.
2. Only explicit `401` sends someone to `/login`. Network/timeout/cold-start/5xx never logs user out; show non-blocking "Reconnecting..." banner and retry.
3. Refresh renders signed-in shell immediately using a non-sensitive signed-in hint; confirm session in background; return to previous URL after sign-in on 401.
4. One cached session hook; route guards never block rendering.
5. Sign-out in one tab signs out other tabs.
6. Same-site `/api` path via frontend rewrite.

## PART D: REMOVE UNNECESSARY LOADING
1. One `GET /api/bootstrap` endpoint returning member, profile status/completeness, unread notification/message counts, shortlist & interest counts.
2. Query cache (stale-while-revalidate), optimistic updates (interests, shortlist, chat), no refetch-on-window-focus except notifications/chat, 24h reference list cache.
3. `<HeartLoader>` ONLY when no cached data AND wait > 800ms; remove minimum display time and fixed delays; no full-screen loader on route changes; tiny inline spinner on saving buttons.
4. Prefetch profile on card hover/touch, next page of results, and Matches/Search code+data after dashboard loads.
5. Polling: <= 10s for open chat, <= 60s for notifications, stop when hidden or offline.
6. Failed request shows Retry after 10s.

## PART E: BACKEND SPEED
1. API and database in the same region, as close to India as possible (e.g. Mumbai).
2. One shared Prisma client + pooled connection.
3. Database indexes for filters, sorts, joins; before/after `EXPLAIN ANALYZE`.
4. One-query lists (no N+1) with thumbnail URL + blur placeholder; `Promise.all` for independent queries.
5. Move slow side work (notifications, emails, audit logs) off the request path.
6. Compression (gzip/brotli), ETag & Cache-Control headers, HTTP keep-alive.
7. `/api/health` runs trivial DB query; keep-warm / 5-minute external pinger guide.
8. In-memory rate-limit counters & session cache.

## PART F: FRONTEND SPEED
1. Code-split by route & lazy-load heavy parts; remove unused packages; initial JS under 200 KB gzip.
2. WebP/AVIF with width/height/srcset, lazy loading below fold, blur placeholder, preloaded landing photo.
3. Self-hosted fonts, used weights only, `font-display: swap`, preload main font.
4. Memoise list cards, debounce search inputs (300ms), no double effects, no console spam.
5. Service worker caching app shell & static files (never private API data or photos).

## PART G: DEPLOY AND PROVE
1. Run all tests, deploy with CLI after backup, smoke-test live URL.
2. Targets: warm API p95 < 200ms, cached nav < 100ms, cold start < 3s (or keep-warm), Lighthouse mobile >= 90 on `/`, `/matches`, `/search`, no full-screen route loader.
3. Playwright tests (local & live) + `1366x768` & `390x844` screenshots + final plain-language report.
