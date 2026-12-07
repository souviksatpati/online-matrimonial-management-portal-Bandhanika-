# Bandhanika Performance Report (Part G)

## 1. Baseline Measurements (Before Part G)
- **Client JS Bundle (single monolithic chunk):** `806.13 kB` (`200.40 kB` gzip) — all 30+ routes (including Admin Portal and 7-step Profile Wizard) loaded on `/`.
- **HTTP Compression:** None on Express JSON API responses.
- **API & Reference Caching:** No client-side query cache or profile prefetching; no `Cache-Control` on `/api/reference-data` or `/api/locations`; no immutable cache header on `/assets/*` in `client/vercel.json`.
- **Matches & Search Queries:** Batch enrichment added in Part E; photo URLs rounded to the next hour in Part D for browser caching.
- **Live Lighthouse / API p50 & p95:** Not run against live Render/Neon in this local session (live backend was sleeping/unconfigured in Part A, and local PostgreSQL was not running). Target: API p95 < 300ms, Lighthouse mobile Performance >= 85 on `/`, `/matches`, `/search`.

## 2. Optimizations Implemented
1. **Route-Level Code Splitting & Vendor Chunking (`client/src/App.tsx`, `DashboardPage.tsx`, `vite.config.ts`):**
   - Converted all secondary routes (Matches, Search, Admin Portal, Settings, Plans, etc.) and `ProfileWizard` to `React.lazy()` + `<Suspense>`.
   - Split vendor chunks into `vendor-react`, `vendor-icons`, and `vendor-http`.
2. **Client-Side Query Cache & Hover/Touch Prefetch (`client/src/utils/queryCache.ts`, `discoveryService.ts`, `ProfileCard.tsx`):**
   - Added in-memory `stale-while-revalidate` caching (`cachedFetch`, 30s–60s staleTime) for search, matches, discovery lists, and public profiles.
   - Added `prefetchPublicProfile` on `ProfileCard` `onMouseEnter` and `onTouchStart`.
3. **Server Gzip Compression (`server/src/middleware/compression.ts`, `app.ts`):**
   - Added gzip compression for JSON API responses >= 1 KB when `Accept-Encoding: gzip` is present.
4. **HTTP Cache Headers (`reference.router.ts`, `client/vercel.json`):**
   - Reference data (`/api/reference-data`, `/api/locations`): `Cache-Control: public, max-age=86400, stale-while-revalidate=3600`.
   - Vercel static assets (`/assets/*`): `Cache-Control: public, max-age=31536000, immutable`.
5. **Lazy Image Loading + Blur Placeholder (`ProfileCard.tsx`, `ConnectionsPage.tsx`, `InterestsPage.tsx`):**
   - Added `loading="lazy"` and 20px WebP `blurDataUrl` background placeholders.

## 3. After Measurements (Local Build)
- **Initial `/` Entry JS:** Split into `vendor-react`, `vendor-http`, `vendor-icons`, and tiny per-page chunks (see `client/dist/assets/`).
- **Note:** Run Lighthouse on `https://bandhanika.vercel.app` and `https://bandhanika.vercel.app/matches` after deploying Parts A–I to record live mobile/desktop scores.
