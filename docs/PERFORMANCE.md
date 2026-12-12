# Bandhanika Performance Audit & Baseline (Part A)

## 1. Infrastructure & Regions (Users in Kolkata, India)
| Layer | Provider | Region | Notes |
| --- | --- | --- | --- |
| **Frontend** | Vercel (`https://bandhanika.vercel.app`) | Global Edge (`bom1` Mumbai POP) | Rewrites `/api/:path*` to Render (same-site cookies) |
| **Backend API** | Render (`https://bandhanika.onrender.com`) | US (Oregon / Free Tier) | Sleeps after 15 min idle; cross-continent hop from India |
| **Database** | Neon PostgreSQL | `us-east-2` (Ohio, AWS) | Uses pooled `-pooler` URL; separate US region from Render |
| **Photo Storage** | Cloudflare R2 (prod) / local disk (dev) | Auto / Global | Private bucket with hourly-aligned signed URLs |

**Plain-language region impact:** A user in **Kolkata** connects to Vercel in **Mumbai**, which forwards `/api/*` to **Render in the US**, which queries **Neon in Ohio**, and sends the response back to Kolkata. That India ↔ US ↔ US round-trip alone adds **300–550 ms** to every API call.

---

## 2. Measured Baseline Numbers (Live `https://bandhanika.vercel.app`)

### Cold Start & Warm API Latency
- **First API request after idle (`GET /api/health`):** `6,565 ms` (6.56 s)
- **Warm API timings (5 runs each):**
  - `GET /api/health`: `p50 = 368 ms`, `p95 = 573 ms`
  - `GET /api/auth/me`: `p50 = 150 ms`, `p95 = 354 ms`
  - `GET /api/profile`: `p50 = 156 ms`, `p95 = 160 ms`
  - `GET /api/notifications`: `p50 = 148 ms`, `p95 = 174 ms`
  - `GET /api/messages/conversations`: `p50 = 142 ms`, `p95 = 177 ms`

### Lighthouse (Landing `/` on Live Site)
| Page | Mode | Performance Score | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- |
| `/` | Mobile | **80** | `1.0 s` | `3.0 s` | `550 ms` | `0` |
| `/` | Desktop | **98** | `0.3 s` | `1.2 s` | — | `0` |

### Request Waterfall on `/dashboard` and `/matches`
1. **Blocking Step 1:** `AuthContext.tsx` calls `GET /api/auth/me` while `ProtectedRoute.tsx` blocks rendering behind `"Verifying session..."`.
2. **Waterfall Step 2 (only starts after `/api/auth/me` resolves):**
   - `Navbar.tsx` fires `GET /api/notifications`, `GET /api/messages/unread-count`, and `GET /api/profile`.
   - `DashboardPage.tsx` calls `GET /api/profile` again (duplicate!) and lazy-loads `ProfileWizard`.
   - `MatchesPage.tsx` calls `GET /api/matches?tab=recommended` and `GET /api/shortlist`.
3. **Every Route Change:** `Navbar.tsx` includes `location.pathname` in `useEffect` dependencies, re-firing notifications + unread messages on every navigation.

---

## 3. Top 10 Causes of Slowness & Unnecessary Loading Screens (Ranked)
1. **Blocking session gate (`ProtectedRoute.tsx`):** Shows `"Verifying session..."` and hides the entire app until `GET /api/auth/me` returns from the US.
2. **India → US → Ohio cross-region latency + Render free-tier cold starts:** `6.56 s` cold start and `~368 ms` warm DB ping.
3. **No single bootstrap endpoint:** App shell fires 4+ separate requests (`me`, `profile`, `notifications`, `messages/unread-count`) after auth instead of one `GET /api/bootstrap`.
4. **Session check hits PostgreSQL on every request (`session.service.ts`):** Queries `account_sessions` joined with `user` + optional `UPDATE last_active_at` on every API call instead of an in-memory 30s session cache.
5. **Non-401 errors treated as logged-out (`AuthContext.tsx`):** `catch { setUser(null); }` logs users out on timeouts, 502/503 cold starts, or transient network errors.
6. **Aggressive `Navbar.tsx` re-fetching & polling:** Re-fetches notifications + unread messages on every `location.pathname` change and polls even when the tab is hidden.
7. **2s `"Waking up"` overlay & fixed 200ms/400ms loader delays (`api.ts`, `HeartLoader.tsx`):** Full-screen overlay covers the UI after 2s and `HeartLoader` enforces a delay before showing.
8. **Duplicate `/api/profile` calls:** Both `Navbar.tsx` and `DashboardPage.tsx` fetch `/api/profile` separately on load.
9. **Missing query cache & optimistic UI on Interests/Shortlist/Chat:** Switching tabs or returning to Matches/Search/Interests waits for fresh network responses before showing data.
10. **Mobile Lighthouse TBT (`550 ms`) & LCP (`3.0 s`) on `/`:** Hero `<picture>` (`196 kB` WebP / `182 kB` AVIF) and initial JS hydration on slow mobile CPU.
