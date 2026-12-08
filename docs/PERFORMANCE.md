# Bandhanika Performance Report

## 1. Baseline (Before Part G Optimizations)
- **Client JS Bundle (`vite build`):** `805.75 kB` (`200.31 kB` gzipped) in a single monolithic `index.js` chunk (Vite warning: > 500 kB).
- **Heavy Assets:** `ProfileWizard` and all Admin pages were loaded upfront on `/` and `/login`.
- **API & Caching:**
  - Zero client-side API caching (`Matches`, `Search`, `PublicProfile` re-fetched on every navigation).
  - No hover/touch prefetching on profile cards.
  - No `Cache-Control` headers on `/api/reference-data`, `/api/locations`, or Vercel `/assets/*`.
  - Missing composite database indexes on `search_profiles`.
  - Live backend on Render free tier experiences 30–50s cold starts when idle.

## 2. Optimizations Implemented (Part G)
1. **Route-Level Code Splitting & Lazy Wizard:** Converted all secondary and admin routes in `client/src/App.tsx` to `React.lazy` + `<Suspense>`, and lazy-loaded `ProfileWizard` in `DashboardPage.tsx`.
2. **Vendor Chunk Splitting (`client/vite.config.ts`):** Split `react-vendor` (`react`, `react-dom`, `react-router-dom`) and `ui-icons` (`lucide-react`) for long-term browser caching.
3. **Client API Cache & Prefetch (`client/src/utils/apiCache.ts`, `discoveryService.ts`):** Added `staleTime` caching (30–60s) with in-flight request deduplication, hover/touch profile prefetching on `ProfileCard`, and next-page prefetching on `SearchPage`.
4. **Database & Query Optimization:** Added composite indexes on `search_profiles` (`status, gender, age`, `status, published_at`, `status, last_active_at`) and batched card enrichment (`enrichSearchCards`) in 1 round-trip with 480px WebP card photos and inline 20px blur placeholders.
5. **Static & Reference Caching:** Added 1-year `immutable` cache headers for `/assets/*` in `client/vercel.json`, 1-hour `private, max-age=3600` on hourly-aligned photo URLs, and 24-hour `public, max-age=86400` on `/api/reference-data` & `/api/locations`.

## 3. After-Optimization Measurements
- **Main Entry JS Bundle (`index.js`):** Reduced from **`805.75 kB` (`200.31 kB` gzip)** down to **`131.00 kB` (`41.31 kB` gzip)** (~79% smaller initial JS payload!), with `react-vendor` (`164.02 kB` / `53.65 kB` gzip) and `ProfileWizard` (`94.31 kB` / `20.66 kB` gzip) loaded in separate cacheable/lazy chunks.
- **Lighthouse & Live API p50/p95:** Run `npx lighthouse https://bandhanika.vercel.app` (mobile & desktop) after deploying Parts A–H to record final live Lighthouse scores and API p50/p95 latencies.
