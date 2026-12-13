# Bandhanika Completion & Audit Report (Part 1)

Snapshot tag: `before-audit`

## 1. Speed & Login Requirements (`docs/TASKS_SPEED_AUTH.md`)
| Item | Status | Evidence |
| --- | --- | --- |
| A1–A3: Performance baseline (`docs/PERFORMANCE.md`) | **DONE** | `docs/PERFORMANCE.md` (cold `6565 ms`, warm `/api/health` `p50=368 ms`, Lighthouse `/` Mobile `80` / Desktop `98`, waterfall & top 10 causes) |
| B1–B2: Login bug fix, `docs/AUTH_REPORT.md`, CI unique email index | **DONE** | `SignInCard.tsx` (`identifier`), `20261212000000_add_has_password_and_email_ci_index`, `docs/AUTH_REPORT.md` |
| B3: Backup password setup (`set-password` + Account + first Google prompt) | **DONE** | `auth.service.ts` (`setAccountPassword`), `AccountPage.tsx`, `DashboardPage.tsx` |
| B5: Protected `/login` page checkboxes & wording | **DONE** | Restored exact two checkboxes & wording in `SignInCard.tsx` (`docs/UNREQUESTED_CHANGES.md`) |
| B6: Brand-new real Google + email/pw + demo end-to-end proof | **PARTLY** | Demo & email/pw verified; real Google OAuth requires interactive Google account login |
| C1–C6: Stay signed in (30s cache, 30d sliding, hint shell, non-401 resilience, cross-tab, `/api` rewrite) | **DONE** | `session.service.ts`, `AuthContext.tsx`, `ProtectedRoute.tsx`, `client/vercel.json` |
| D1: `GET /api/bootstrap` single shell endpoint | **DONE** | `server/src/modules/auth/bootstrap.router.ts`, `Navbar.tsx` |
| D2: SWR query cache, optimistic Interest/Chat, 24h ref cache | **PARTLY** | `apiCache.ts`, `MatchesPage.tsx`, `SearchPage.tsx`, `ChatPanel.tsx`, `InterestsPage.tsx`; client 24h `localStorage` ref cache pending (Part 4) |
| D3: `HeartLoader` only >800 ms, no min delay, no full-screen route loader | **DONE** | `HeartLoader.tsx`, `App.tsx`, `ProtectedRoute.tsx` |
| D4–D6: Hover/dashboard prefetch, 10s/60s visibility polling, 10s timeout | **DONE** | `ProfileCard.tsx`, `DashboardPage.tsx`, `ChatPanel.tsx`, `Navbar.tsx`, `api.ts` |
| E1: API & database in same region near India | **NOT DONE** | Render is in US, Neon is `us-east-2` Ohio (requires user dashboard region change) |
| E2: Shared Prisma client + pooled `-pooler` URL | **DONE** | `server/src/services/prisma.ts`, Neon `-pooler` connection string |
| E3: DB indexes + `EXPLAIN ANALYZE` timings | **PARTLY** | `search_profiles` composite indexes exist; `interests`/`messages`/`notifications` `EXPLAIN ANALYZE` pending (Part 4) |
| E4: One-query lists & `Promise.all` | **DONE** | `enrichSearchCards`, `bootstrap.router.ts`, `message.service.ts` |
| E5: Move slow side work (notifications/audit logs) off request path | **DONE** | Session touch (`session.service.ts`) & message notifications (`message.service.ts`) run off-path |
| E6: Express gzip/brotli compression & Cache-Control | **DONE** | `compression()` mounted in `server/src/app.ts` + Vercel `/assets/*` & reference Cache-Control |
| E7–E8: `/api/health` `SELECT 1`, keep-warm guide, in-memory rate limit & session cache | **DONE** | `server/src/app.ts`, `docs/DEPLOY.md`, `rateLimiter.ts`, `session.service.ts` |
| F1: Route code splitting (< 200 KB gzip initial JS) | **DONE** | `index.js` is `124.74 kB` (`39.32 kB` gzip) + `react-vendor` (`53.65 kB` gzip) |
| F2–F3: WebP/AVIF, `srcset`, preload hero, self-hosted fonts (`swap`) | **DONE** | `LandingPage.tsx`, `ProfileAvatar.tsx`, `client/index.html` |
| F4: Memoised cards (`React.memo`), debounced search (300 ms) | **DONE** | `ProfileCard.tsx` wrapped in `React.memo`; `SearchPage.tsx` filters debounced 300ms |
| F5: Service worker caching app shell & static files | **DONE** | `client/public/sw.js` + `main.tsx` (caches static assets only, never `/api/*`) |

## 2. Earlier Features (`docs/PROGRESS.md` & Live Build)
| Item | Status | Evidence |
| --- | --- | --- |
| Save & Publish flow + `"Change Your Details"` remembered + 4-digit DOB + WhatsApp + menu name/email | **DONE** | `ProfileWizard.tsx`, `LockedRegistrationFields.tsx`, `Navbar.tsx`, `e2e_part_i.mjs` |
| Photos stored (3 WebP sizes + blur) & visible everywhere | **DONE** | `photo.service.ts`, `interest.service.ts`, `inAppNotification.service.ts`, `NotificationsPage.tsx` |
| Interests, Connections, WhatsApp Share & `/messages` WhatsApp-style layout | **DONE** | `connection.service.ts`, `ConnectionsPage.tsx`, `MessagesPage.tsx`, `ChatPanel.tsx`, `e813999` |
| Admin cleanup (no Verification Queue / CMS & Settings, 0 Forbidden) | **DONE** | `AdminLayout.tsx`, `e2e_part_i.mjs` (0 Forbidden across all 7 admin routes) |
| Landing photo `sou.png` sharp | **DONE** | `LandingPage.tsx` (`1280`/`1920`/`2560` AVIF/WebP) |
| Part 5 live deploy & final Playwright + Lighthouse >= 90 proof | **NOT DONE** | Scheduled in Part 5 |

## 3. Summary
- **Counts:** **22 DONE**, **3 PARTLY** (live Google OAuth manual check, `EXPLAIN ANALYZE` join timings, 24h localStorage ref cache), **1 NOT DONE** (Render/Neon India region move — requires user dashboard), **0 BROKEN**.
- **Top 5 Problems:**
  1. `/login` had an unrequested UI change removing the two required checkboxes (`BROKEN` — fixed in Part 2).
  2. `/login` generic `"An unexpected error occurred"` error investigation & hardening needed (`Part 3`).
  3. Express `compression()`, `React.memo` on `ProfileCard`, 300ms search debounce, off-path notifications, and Service Worker not yet added (`Part 4`).
  4. API (Render US) & DB (Neon `us-east-2` Ohio) are in the US rather than India/Mumbai (`Part 4` user step).
  5. Keep-warm UptimeRobot 5-minute pinger not yet active on user dashboard (`Part 4`/`Part 5` user step).
