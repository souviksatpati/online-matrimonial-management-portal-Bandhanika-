# Project Progress & Status

## What is DONE
- **Big Change Request — PART F (Full Verification & Multi-Viewport Screenshots)**:
  - Added `partf.scripts.and.returning.test.ts` covering mocked Google OAuth callback (PKCE + state + nonce + RS256 ID token), consent enforcement, returning-user `ACTIVE` profile state, `db:seed-demo` idempotency, and `db:clean-demo`.
  - Verified landing page (`1366x768`, `1536x864`, `1920x1080`, `390x844`), sign-in card, dashboard before/after details, and right-side wizard drawer via Playwright (`docs/screenshots/partf/`).
- **Big Change Request — PART E (10 Fictional Demo Profiles & AI Portraits)**:
  - Generated 10 synthetic adult Indian portraits (5 men, 5 women) via `image-generator` into `image/seed-photos/men/` and `image/seed-photos/women/` and processed them through `sharp` + `LocalPrivateStorage` (WebP, EXIF stripped, thumbnail, dHash).
  - Added `npm run db:seed-demo` and `npm run db:clean-demo` (refuse production, idempotent, `is_demo = true`), seeding 10 diverse fictional profiles (ages 25–34, 10 cities, including one divorced profile with 1 child).
- **Big Change Request — PART D (Dashboard Header, Right Card, Drawer & Returning-User Logic)**:
  - Replaced the floating overlay header on `/dashboard` with a slim solid `#FFFDF9` top bar (`h-14`) in `Navbar.tsx` so `sec.png` and its top-left `"Bandhanika"` wordmark remain 100% uncovered.
  - Moved the compact Details Card (`~410–430px`, `bg-[#FFFDF9]/96`, WCAG AA dark text) to the right side over the empty peach area of `sec.png`, and converted the expanded wizard into a full-height right-side drawer (`w-[min(640px,92vw)]`) with internal scroll, sticky header/footer, `Esc` and Minimise support.
  - Enforced returning-user label logic: shows `"Enter Your Details"` / `"Continue Your Details (xx%)"` while incomplete, and ONLY `"Change Your Details"` once confirmed/published.
- **Big Change Request — PART C (Landing Page 100svh & Clean Hero)**:
  - Removed ghost text `"ngs"` from `header-clean-foreground.png` & `header-hero-composite.png` and smoothed `header-floral-backdrop.png` to eliminate the muddy smudge.
  - Rebuilt `LandingPage.tsx` to fit cleanly in `100svh` on desktop (`1366x768`, `1536x864`, `1920x1080`) with zero vertical scroll, keeping both bride and groom faces visible (`object-[68%_16%]`).
  - Embedded the compact Google Sign-In card (2 required checkboxes + official Google button + dev picker) and a Sign-In modal triggered from the top-right button, with D6-compliant trust badges.
- **Big Change Request — PART B (Google-Only Sign-In & Onboarding)**:
  - Unified `/login` and `/register` onto one Google-only sign-in card (`SignInCard.tsx`) with Google's official button style and two required consent checkboxes (Terms 18+ matrimonial use, DPDP Act 2023 Privacy Notice).
  - Upgraded `googleOAuth.service.ts` to full OAuth 2.0 Authorization Code + PKCE (`S256`) + `state` + `nonce` + RS256 JWKS `id_token` verification, `openid email profile` scopes only, zero Google token storage, and server-side consent enforcement before creating any new user.
  - Added development-only sign-in picker (`ENABLE_DEV_LOGIN=true`, refused in production) listing demo users and a blank new user.
  - Moved `profileFor`, `gender`, `dateOfBirth` (18+ server-validated), and `mobile` + OTP verification (`POST /api/profile/mobile-otp/request`, `/verify`) into Step 1 of the details wizard (`LockedRegistrationFields.tsx`).
- **Big Change Request — PART A (Backup & Clean Development Database)**:
  - Created full PostgreSQL backup `E:\matrimonial_portal\backups\bandhanika_20261202_093309.dump` (251.95 KB) via `scripts/backup.ps1`.
  - Added `npm run db:clean` (`server/src/scripts/dbClean.ts`), which refuses production, prompts for `YES` confirmation, truncates all user/application data tables while preserving schema, migrations, plans, settings, reference tables, and admin accounts, and clears `server/private-uploads/`.
  - Cleared browser-side draft/wizard `localStorage` and `sessionStorage` keys on sign-out in `AuthContext.tsx`.
- **Google OAuth 2.0 Login & Sign-Up**:
  - **Database Migration (`20261201194000_add_google_oauth`)**: Added nullable unique `google_id` on `users`.
  - **Backend (`googleOAuth.service.ts`, `auth.controller.ts`, `auth.router.ts`)**: Implemented OAuth 2.0 Authorization Code + PKCE (`S256`) + HMAC-signed `HttpOnly` `state` cookie flow (`GET /api/auth/google`, `GET /api/auth/google/callback`). Existing verified accounts sign in directly; new Google users are directed via a signed 15-minute `HttpOnly` pending cookie (`GET /api/auth/google/pending`, `POST /api/auth/google/complete-signup`) to provide required matrimonial fields (`mobile`, `gender`, `dateOfBirth` 18+, `profileFor`, and DPDP Act consents) before account creation.
  - **Frontend (`GoogleSignInButton.tsx`, `LoginPage.tsx`, `RegisterPage.tsx`, `GoogleSignupPage.tsx`)**: Added "Continue with Google" / "Sign up with Google" buttons and `/google-signup` completion flow.
  - **Tests (`google.oauth.test.ts`)**: 5/5 integration tests passing.
- **PART C: Security, Operations & Go-Live (Step 10 Part C)**:
  - **Security Hardening & Production Guards (`config/index.ts`, `middleware/security.ts`, `middleware/rateLimiter.ts`, `app.ts`)**: Enforced `NODE_ENV=production` startup refusal for any dev/mock provider (`manual_stub` photo scanner, `console`/`mock`/`sms_dummy`/`email_dummy` notifications, `manual_review`/`licensed_vendor` verification, `local` storage without override, and `dev_`/`dev_only_` secrets). Added general `apiRateLimiter` on `/api`, `ws:`/`wss:` CSP `connectSrc` for Socket.IO, and fixed `adminPaymentRouter` route-level RBAC scoping so payment middleware never intercepts unrelated `/api/admin/*` routes.
  - **Cross-Module IDOR & Upload Abuse Suite (`security.idor.test.ts`)**: Added 11 integration tests verifying Helmet headers, CORS origin rejection, disguised non-image upload rejection, undersized image rejection, and cross-user IDOR blocking across photos, interests, connections, tax invoices, and admin endpoints.
  - **Operations, Backup & Containers**: Updated `.env.example` with all environment variables, added `scripts/backup.ps1` and `scripts/restore.ps1` (`pg_dump`/`pg_restore` tested against local PostgreSQL), and added `docker-compose.yml` for local multi-container runs.
  - **Deployment, Incident & Go-Live Docs**: Created [DEPLOY.md](file:///E:/matrimonial_portal/docs/DEPLOY.md) (hosting options with INR costs, SSL, rollback), [INCIDENT_RUNBOOK.md](file:///E:/matrimonial_portal/docs/INCIDENT_RUNBOOK.md) (CERT-In 6-hour & DPDP Act breach procedures), and [GO_LIVE.md](file:///E:/matrimonial_portal/docs/GO_LIVE.md) (legal, TRAI DLT, Razorpay, S3, and staffing checklist).
  - **Appendix A Traceability Audit (PRD §29)**:
    - **DONE (22/26):** Report handler & queues; anti-scraping & ID enumeration; interest expiry (30d + reminders); marriage-age rules; chat fraud/contact leakage guardrails; family delegates; contact sharing flow; first-message & women-first controls; two-way matching & daily picks; interest notes & quiet decline; discovery filters; full profile fields; photo-access requests; hide-from rules; OTP login & TOTP 2FA; background jobs (5 schedulers); NFRs & security ops; anti-dowry content rules; horoscope-ready fields; MVP trimming (D5); monetisation & GST invoicing; inactivity hider & "found my match".
    - **PARTLY (4/26):** Real verification (Level 1–3 flows & manual queue DONE; licensed vendor adapter DEFERRED); automated photo moderation (Sharp/EXIF/hash/quarantine/queue DONE; external NSFW AI adapter DEFERRED); regional language readiness (`en`/`hi`/`bn` i18n scaffolding DONE; full form/email translation DEFERRED); WhatsApp & DLT (interfaces/caps/templates/logs DONE; TRAI DLT & Meta Business approvals DEFERRED to Go-Live).
    - **DEFERRED (0/26):** All Appendix A items have either full implementation or defined interfaces/scaffolding.
- **PART B: Public Site, CMS Pages, Accessibility & Polish (Step 10 Part B)**:
  - **CMS-Backed Pages & Public Endpoints (`admin.router.ts`)**: Added public CMS endpoints (`GET /api/cms/content/:slug`, `GET /api/cms/faqs`, and `GET /api/cms/success-stories` strictly enforcing `isPublished: true` and `metadata.consentConfirmed: true` per D11).
  - **All Public Frontend Pages**:
    - `/about` (`AboutPage.tsx`): Mission, direct dignity, four core pillars.
    - `/how-it-works` (`HowItWorksPage.tsx`): Six-step journey from registration to safe contact sharing.
    - `/success-stories` (`SuccessStoriesPage.tsx`): Consented stories only, with loading, empty, and retry states.
    - `/contact` (`ContactPage.tsx`): Submits inquiries via `POST /api/support/tickets`, returns ticket tracking ID, displays Grievance Officer details.
    - `/faq` (`FaqPage.tsx`): Live search, category tabs, and accessible accordion.
    - `/privacy` (`PrivacyPolicyPage.tsx`): DPDP Act 2023 principles (marked "Draft Document – Subject to Final Legal Review").
    - `/terms` (`TermsOfServicePage.tsx`): Minimum marriage eligibility ages (M:21+, F:18+), anti-dowry declaration (Dowry Prohibition Act 1961), two-reviewer ban rules (marked "Draft Document – Subject to Final Legal Review").
    - `/safety` (`SafetyCenterPage.tsx`): Safe meeting checklist, financial fraud red flags, reporting guidelines.
    - `/grievance` (`GrievancePage.tsx`): Statutory Grievance Redressal Officer under DPDP Act §10.5 & §18.1 with ticket escalation.
  - **Landing Page Trust Badges (D6)**: Retained original hero photo design; updated trust badges to earned claims: "Contact-verified profiles", "Built with DPDP Act privacy principles", and "Report and block tools built in".
  - **Navigation & Mobile Layout**:
    - `PublicHeader.tsx`: Responsive marketing navigation, language switcher, mobile hamburger drawer.
    - `PublicFooter.tsx`: 4 columns, statutory DPDP principles note, language switcher, legal draft disclaimer.
    - `MobileBottomNav.tsx`: Fixed bottom navigation for authenticated mobile applicants.
  - **Quality, Accessibility & Scaffolding**:
    - Accessible focus styling (`:focus-visible`) and reduced-motion support (`@media (prefers-reduced-motion)`).
    - SEO meta tags via `useSeoMeta.ts` (`index,follow` on public pages; `noindex,nofollow` on applicant profiles and admin).
    - Lightweight dictionary scaffolding for English (`en`), Hindi (`hi`), and Bengali (`bn`) with React context switcher.
  - **Playwright End-to-End Verification (`scripts/run_e2e_journey.mjs`)**: Verified complete applicant lifecycle (Registration -> Profile completion -> Search -> Send Interest -> Accept Connection -> Real-time Chat -> Lodge Report) with screenshots captured at 1280px desktop and 375px mobile viewports (`docs/screenshots/`).
- **PART A: Plans, Entitlements and Payments (Step 10 Part A)**:
  - **Database Migration (`20261201020000_add_plans_payments_subscriptions`)**: Added `membership_plans` (editable database rows: Free, Silver, Gold, Platinum), `entitlements`, `subscriptions`, `payment_transactions`, `payment_refunds`, `invoices`, and `webhook_events` (with unique `event_id` constraint for idempotency).
  - **Unified Entitlement Engine (`entitlement.service.ts`)**: Replaced hardcoded limits with a single entitlement service enforcing daily interests, pending requests, profile views, advanced filters, featured placement, and priority support. Free core stays free: basic chat and all safety features remain accessible without payment (D4). No dark patterns or hidden auto-renews.
  - **Payment Processing (`payment.service.ts`, `payment.router.ts`)**: Server-side order creation (`create-order`), cryptographic HMAC-SHA256 signature verification (`verify`), and duplicate-safe webhook handling (`webhook`). "Paid but browser closed" flow recovers automatically through the webhook. Generated tax invoices with 18% GST breakdown (CGST 9% + SGST 9%) and download endpoint.
  - **Payment Gateways & Dev Mode (`mock.gateway.ts`, `razorpay.gateway.ts`)**: Pluggable interface supporting test-mode MockPaymentGateway (strictly blocked from production startup per D7) and production Razorpay gateway using environment keys.
  - **Lifecycle & Background Expiry Job (`subscriptionExpiry.job.ts`)**: Background job that flags expired subscriptions, rolls user entitlements back to the Free plan tier, and records audit history. Admin refund endpoint with automatic entitlement reset and immutable audit logging.
  - **Frontend Interfaces**:
    - `/plans`: Database-driven membership pricing cards with active entitlement usage meter, transparent D4 banner, and GST checkout modal.
    - `/payment-history`: Active subscription status, voluntary cancellation action, printable/downloadable tax invoices, and transaction ledger.
    - `/admin/payments`: Real-time financial dashboard for Super Admins and Payment Admins showing gross revenue, total refunds, net revenue, active subscriber counts, plan features overview, and transaction refund workflow.
  - **Automated Tests & Quality**: 14/14 payment & entitlement integration tests passing, 100% server typecheck, 100% client typecheck, and successful production builds for both client and server.
- **Step 9: Email & SMS Channels, Privacy Controls & Account Lifecycle**:
  - **Database Migration (`20261201010000_add_channels_privacy_lifecycle`)**: Extended `privacy_settings` with profile visibility, who can send interests, first-message control, pause interests, online status & last-seen toggles. Extended `notification_preferences` with email/sms/whatsapp toggles, event toggles, quiet hours (`quietHoursStart`/`quietHoursEnd`), digest frequency, unsubscribe token. Extended `users` with TOTP 2FA secret/status, last active timestamp, inactivity hidden timestamp, matched timestamp/outcome/consent. Added `notification_delivery_logs`, `data_deletion_requests`, `account_recovery_requests`.
  - **Channels & Delivery Engine (`channel.service.ts`)**: Nodemailer email with local dev mailbox (`devEmailQueue`); SMS provider interface with dev mock (no vendor hardcoded); WhatsApp stub with template logs; delivery logging with masked PII; enforcement of channel preferences, quiet hours (with security alert bypass), frequency caps (10/day for SMS/WhatsApp); 1-click unsubscribe endpoint. Real-world to-do noted: register commercial SMS DLT header/templates (TRAI mandate) and Meta WhatsApp business templates before production launch.
  - **Privacy Controls (`privacy.service.ts`, `PrivacySettingsPage.tsx`)**: Profile visibility (`everyone`, `connections`, `hidden`), hide my profile from specific people (`hidden_from_rules` by Matrimony ID, city, employer), interest sender rules (`all`, `verified_only`, `must_haves_only`, `with_photo_only`), pause interests toggle, online status & last-seen visibility, blocked users management (`/api/blocks`).
  - **Account Settings & Security (`account.service.ts`, `AccountSettingsPage.tsx`)**: Password change with Argon2id and automatic session revocation, optional RFC 6238 TOTP two-factor authentication, active sessions and device list, safe account recovery with verified email and mandatory 72-hour cooling-off period.
  - **Account Lifecycle & DPDP Compliance**: Pause and reactivate profile; "I Found My Match" flow (engaged/married, closes pending requests neutrally, optional success story with separate consent); DPDP Act 2023 personal data export (JSON archive without credentials); account deletion request with 30-day grace period, user cancelation, and automated cascade purge background job; 180-day inactivity profile hider background job.
  - **Frontend Pages**: `/settings/privacy`, `/settings/notifications`, `/settings/account`, `/settings/blocked`, and `/help` (with statutory Grievance Officer details per DPDP Act §10.5 & §18.1).
  - **Automated Tests & Quality**: All 19 integration tests pass, total 127 automated tests passing monorepo-wide (105 server + 22 client), 0 lint errors, clean typecheck, and clean production build.
- **Step 8: Verification Tiers & Family Delegates**:
  - **Database Migration (`20261129180000_add_verification_and_delegates`)**: Added `verification_requests`, `profile_delegates`, and `delegate_consent_events`; added pending mobile, family-assisted profile fields, and delegate-attributed interest responses. Applied additively to the development and isolated test databases.
  - **Verification (`verification.service.ts`)**: Level 1 uses verified email + mobile; Level 2 accepts private, metadata-stripped selfies for Profile Verification Admin review after explicit, versioned consent; optional Level 3 stores only document type, consent, match result, and decision metadata. No Aadhaar numbers or government-ID images are accepted or retained. Badges state the earned check; appeals, configurable re-verification, mobile-change invalidation, and selfie retention are implemented. “Verified only” search requires level 2 or above.
  - **Delegate access (`delegate.service.ts`)**: Owners invite existing accounts and confirm with an OTP to their verified mobile. Permissions are server-enforced; scope changes and revocations are immediate and consent events are recorded. Delegated interest responses are labelled with the delegate relationship. Adult-owner OTP consent is required before a family-managed profile can publish; the optional family-assisted label is owner-controlled.
  - **Frontend**: Added `/verification`, `/family-access`, and `/admin/verification`, including verification status/appeals, selfie and ID-type submissions, invite/OTP/scope/revoke controls, delegated profile and interest actions, and a visible “Acting on behalf of” banner.
  - **Admin privacy**: Only Profile Verification Admin can access the review queue, details, or expiring selfie links; Super Admin is also denied. Added regression tests for unauthorized roles and delegate scope/revocation behavior.
  - **Privacy logging**: HTTP request logs now contain only route templates, method, status, and duration; request bodies, query values, IPs, and user agents are omitted. Development OTP output is restricted to development mode and masks recipients.
  - **Validation**: PostgreSQL was checked before database tests. The full server suite passes (86 tests) against a separate `matrimonial_portal_test` database; client tests pass (22); type-check, lint, and builds pass. The client bundler reports a large-chunk advisory.
  - **Provider limitation**: Development uses the manual review queue. The licensed vendor adapter is intentionally unimplemented; production startup refuses that provider, and no external service or credentials are fabricated.
- **Step 7: The Admin Panel & Trust-and-Safety System**:
  - **Database Migration (`20261129172804_add_admin_moderation_cms`)**: Added `admin_roles`, `admin_permissions`, `admin_role_permissions`, `admin_users`, `admin_sessions`, `admin_audit_logs`, `moderation_flags`, `moderation_actions`, `user_risk_scores`, `support_requests`, `support_ticket_messages`, and `cms_contents`.
  - **Admin Auth & RBAC (`admin.auth.service.ts`, `admin.rbac.middleware.ts`, `admin.roles.ts`)**: Independent admin authentication at `/admin` (separate `admin_users` table, Argon2id passwords, 5-attempt lockout, 8-hour session lifetime, RFC 6238 TOTP 2FA, dedicated `bandhanika_admin_session` cookie). Server-side RBAC for 5 roles: `SUPER_ADMIN`, `PROFILE_VERIFICATION_ADMIN`, `CUSTOMER_SUPPORT_ADMIN`, `PAYMENT_ADMIN`, and `CONTENT_MODERATOR`.
  - **Privacy Guardrails (D3)**: Strict anti-snooping middleware (`preventChatSnooping`) prevents admins from viewing chat messages unless submitted as report evidence; `preventDocSnooping` isolates verification documents exclusively to Profile Verification Admins.
  - **Moderation Engine (`admin.moderation.service.ts`)**: Profile review queue (approve, reject with mandatory reason, request corrections; admins cannot edit applicant content per PRD 4.5), photo moderation queue (from Step 3), user enforcement (hide profile, temporary suspend with session termination, restore, and permanent ban with mandatory 2-reviewer co-sign per PRD 10.3).
  - **Reports & Trust-and-Safety (`admin.reports.service.ts`)**: Queue by category/severity, attached message snapshot inspector, honest reporter status tracking (`RECEIVED`, `UNDER_REVIEW`, `ACTION_TAKEN`, `CLOSED`, `DISMISSED`), and PRD 10.4 automated risk threshold background job (auto-hiding high-risk profiles).
  - **Support & Grievance Officer (`admin.support.service.ts`)**: Help page ticket submission for applicants and guests, admin ticket assignment and reply thread, ticket resolution status, and Grievance Officer statutory contact details endpoint (§10.5, §18.1).
  - **CMS & Dynamic Settings (`admin.cms.service.ts`)**: CMS content manager (FAQs, policy notices, success stories with mandatory recorded user consent verification per D11), and dynamic system settings (D10 matching weights, manual profile approval toggle, minimum marriage age rule).
  - **Append-Only Audit Trail (`admin.audit.service.ts`)**: Every administrative and moderation action is automatically logged with actor ID, target, action type, IP address, user agent, and timestamp.
  - **Frontend Admin Portal (`/admin/*`)**: Modern, dark-themed admin layout with responsive sidebar, dashboard overview metric cards, pending profiles queue with inspect modal, photo review grid, reports queue with evidence dialog, user search with enforcement modals, support ticket management thread, CMS editor, and audit log viewer.
  - **Seed & Verification**: Created `npm run seed:admin` for dev setup (`admin@bandhanika.com`). All 21 admin RBAC & privacy integration tests passing, total 91 automated tests passing monorepo-wide (69 server + 22 client), 0 lint errors/warnings, and clean production build.
- **Step 6: Real-time Messaging Between Accepted Connections**:
  - **Database Migration (`20261129170211_add_chat_reports`)**: Added `conversations`, `conversation_members`, `messages`, `message_read_receipts`, `reports`, `report_evidence`, and `report_status_history`.
  - **Real-Time Engine (`chat.service.ts`, `socketServer.ts`)**: Socket.IO authenticated via session cookies, room authorization checking active connections and block status, message pagination, delivery/read receipts, typing indicators, and in-app notifications for offline recipients.
  - **Trust & Safety Guardrails (PRD 9.5, D5)**: Server-side PII masking (phone, email, UPI, URLs, social handles) on early messages until contact exchange is approved; scam and financial fraud keyword warning patterns; text and system message scope.
  - **Reporting & Blocking (`safety.service.ts`)**: In-chat reporting with optional message evidence snapshot, mutual blocking with immediate chat termination.
  - **Frontend & Tests**: Real-time `/messages` chat interface, safety banner, evidence picker, and unread badges. All tests passing.
  - **Database Migration (`20261129165359_add_interests_connections_notifications`)**: Added `interest_requests` (with unique partial index `uq_interest_pending_pair` on `pair_key WHERE status = 'PENDING'`), canonical `connections` (`chk_connections_canonical_pair` ensuring `user_a < user_b`), `connection_history`, `contact_share_requests`, `contact_share_logs`, `notifications`, `notification_preferences`, and `entitlements`.
  - **Interests API (`interest.service.ts`, `interest.router.ts`)**: Send interest (validates ACTIVE profiles, blocks, `hidden_from_rules`, configurable male marriage-age 21+ check, duplicates, 90d decline / 7d withdraw cooldowns, daily & pending entitlement limits, inbound cap, moderated 200-char optional note), accept/reject (neutral or quiet)/withdraw, sent/received/limits endpoints, and transactional simultaneous mutual-send auto-accept into a single connection.
  - **Expiry & Reminder Job (`interestExpiry.job.ts`)**: Expires overdue `PENDING` requests after 30 days (with 90d cooldown) and sends day-7 and 3-days-before-expiry reminders.
  - **Connections & Contact Sharing (`connection.service.ts`, `connection.router.ts`)**: List/end connections, `first_message_rule` (`either`, `initiator_only`, `recipient_only`), and explicit per-field (`phone`/`email`) contact share requests (request, approve, decline, revoke + `contact_share_logs` + safe-meeting tips); contact info is never revealed automatically on accept.
  - **In-App Notifications (`inAppNotification.service.ts`, `notifications.router.ts`)**: Unread count, list, mark read/all read, delete, and per-event notification preferences; notification text never includes sensitive PII.
  - **Frontend & Tests**: Added `/interests`, `/connections`, `/notifications` pages, navbar links + notification bell badge (`Navbar.tsx`), and Send Interest actions on `ProfileCard.tsx` and `PublicProfilePage.tsx`. All 70 automated tests pass (48 server + 22 client), clean typecheck, lint, and build.
- **Step 4: Search, Matching, Shortlist & Profile Views**:
  - **Database Migration (`20261129161045_add_search_matches_shortlist_views`)**: Added `search_profiles` read model (safe fields only, indexed), `saved_searches`, `shortlisted_profiles`, `profile_views` (90-day retention), `match_feedback`, `daily_recommendations`, `system_settings` (D10 weights), `blocked_users`, and `hidden_from_rules`, plus `profileViewVisibility` on `privacy_settings`.
  - **Search & Anti-Scraping (`search.service.ts`, `antiScraping.ts`, `visibilityHelper.ts`)**: Basic & advanced filters, exact `matrimony_id` lookup, pagination depth cap (200), per-account/IP graduated rate limits with bulk-access anomaly logging, and mutual exclusion for blocks and `hidden_from_rules`.
  - **Two-Way Matching (`matching.service.ts`)**: Configurable weights in `system_settings` (D10 defaults), strict `must-have` filters, two-way reciprocal check (never exposing B's preferences), match % + matched criteria, daily picks (10–20/day), discovery lists (`latest`, `recently_joined`, `verified`, `recently_active`), and private "Not interested" feedback.
  - **Shortlist & Views (`shortlist.service.ts`)**: No-duplicate shortlist with private note, Recently Viewed, Who Viewed Me (reciprocal-visibility rule), and visibility-enforced `GET /api/profiles/:matrimonyId`.
  - **Frontend & Dev Seed**: Built `/matches`, `/search`, `/profiles/:matrimonyId`, `/shortlist` pages + navbar links, and `npm run seed:dev` (60 dev-only fake profiles with generated WebP photos; refuses production).
  - **Tests**: 64 automated tests passing (42 server + 22 client).
- **Step 3: Photos & Private File Storage**:
  - **Database Migration (`20261129160442_add_photos_and_access`)**: Added `profile_photos`, `photo_hashes`, `photo_access_requests`, and `photo_access_logs` tables.
  - **Private Storage & Production Guard (`localPrivateStorage.ts`, `config/index.ts`)**: Built `StorageInterface` with `LocalPrivateStorage` (`server/private-uploads/`, gitignored, never served as static files) and `S3StorageStub`. Server refuses local storage in production unless `ALLOW_LOCAL_STORAGE_IN_PROD=true`.
  - **Sharp Pipeline & Scanner Stub (`imageProcessor.ts`, `photoScanner.ts`)**: Validates real JPEG/PNG/WebP content (<= 5 MB, >= 400x400px, max 6 photos, rejects banner/ID-like aspect ratios), strips EXIF/GPS, re-encodes to WebP + thumbnail, computes 64-bit `dHash`, flags cross-account duplicates (flag only), and routes new uploads to `pending_scan` ("Pending manual review").
  - **Authorized Serving & Photo Access (`photo.service.ts`, `signedUrl.ts`)**: Serves photos via short-lived HMAC-signed `/api/photos/view/:photoId` links enforcing owner, scan status, visibility (`everyone`, `connections`, `private`), blur-until-connected, and `photo_access_requests` (request, approve, deny, revoke + logs).
  - **Frontend & Tests**: Connected `Step6Photos.tsx` + `HttpProfileService` with upload progress bar, previews, reorder, set main, delete, and visibility controls. 57 automated tests passing (35 server + 22 client).
- **Step 2: Profile Data Backend (Connected Wizard to PostgreSQL)**:
  - **Database Migration (`20261129155240_add_profile_wizard_tables`)**: Added `profiles`, `personal_details`, `education_details`, `career_details`, `family_details`, `user_addresses`, `partner_preferences`, `preference_values`, `privacy_settings`, `profile_horoscope_details`, `reference_categories`, and `reference_values` with indexes and PostgreSQL `CHECK` constraints (`height_cm`, `married <= total siblings`, `age_min <= age_max`, `height_min <= height_max`).
  - **Column-Level Encryption (`encryption.ts`)**: `birthTime` and `birthPlace` are encrypted at rest with AES-256-GCM using `FIELD_ENCRYPTION_KEY`.
  - **Backend APIs**: Implemented `GET /api/profile`, `PUT /api/profile`, `PUT /api/profile/draft`, `PATCH /api/profile/section/:section`, `GET /api/profile/completeness`, `POST /api/profile/publish`, `GET /api/reference-data`, and `GET /api/locations` with Zod validation, free-text moderation (phone/email/URL/UPI/Aadhaar/dowry), marriage-age & manual-approval config flags, and owner-only authorization.
  - **Frontend Integration (`HttpProfileService`)**: Switched `profileService` to `HttpProfileService` (keeping `MockProfileService` fallback only for `?preview=signed_in`), wired server field error display, and displayed real profile status & completeness on `/dashboard`.
  - **Tests**: 53 automated tests passing (31 server + 22 client), clean typecheck, lint, and production build.
- **Step 1: Project Blueprint Documents (No Code / No DB Changes)**:
  - Saved master instructions in `AGENTS.md` (6,960 chars) and reviewed all contradictions across `AGENTS.md`, `docs/PRD.md` (v1.1), and `docs/ORIGINAL_BRIEF.md`.
  - Created 8 blueprint documents in `docs/`:
    - `docs/SRS.md` (all 14 modules marked `DONE`, `PLANNED`, or `DEFERRED`)
    - `docs/ROLES_PERMISSIONS.md` (Applicant, Family Delegate, and 5 Admin roles matrix)
    - `docs/WORKFLOWS.md` (core flows + edge cases)
    - `docs/ARCHITECTURE.md` (Mermaid system diagram + security architecture)
    - `docs/ER_DIAGRAM.md` (complete Mermaid ER diagram of all 60 planned tables + plain-language descriptions)
    - `docs/API_DOCUMENTATION.md` (all existing & planned endpoints by step)
    - `docs/DECISION_LOG.md` (Brief vs. PRD v1.1 vs. Our Decision + 5 decisions needed from user)
    - `docs/ROADMAP.md` (Steps 2–12 deliverables and risks)
- **Full-Bleed Dashboard Layout & Floating Profile Entry Card (`/dashboard`)**:
  - **Full-Screen Background (`sec.png`)**:
    - `sec.png` (2752×1536) and WebP variant (`sec.webp`) now fill the entire screen edge-to-edge and top-to-bottom behind the header (`h-[100svh] min-h-[100vh] overflow-hidden`).
    - Zero outer window scrolling in normal state; only the expanded profile card scrolls internally.
    - Zero overlay, tint, darkening, or blur on the image—kept 100% natural, bright, and sharp.
    - Removed redundant text overlays ("Verified Matrimonial Profiles" badge and "Where Every Heart Finds Its Connection" headline).
    - Preserved picture's own message: "Bandhanika" top wordmark and "Marriage is not about age / It's about finding the Right person" are fully visible and clear.
    - Preloaded `sec.webp` in `index.html` with `fetchpriority="high"`.
  - **Transparent Header with Enhanced Logo Card (`Navbar.tsx`)**:
    - Positioned transparently over the picture (`absolute top-0 left-0 right-0 z-30`).
    - Top-left Bandhanika logo housed in a rounded ivory card (`bg-[#FFFDF9]/95`, soft shadow, border) scaled to 64–72px tall on desktop (52px on mobile).
    - Top-right solid crimson button ("Enter Your Details" / "Continue Your Details" / "Edit Your Details", $\ge$ 44px) and rounded account menu (only "Account and security" and "Sign out").
  - **Floating Details Entry Card at Lower-Left (`DashboardPage.tsx`)**:
    - Pinned to bottom-left corner (`bottom: 24px, left: 24px` on desktop, `16px` on mobile, rounded 24px, ivory/white at 92% opacity, soft backdrop blur, shadow).
    - Overlay sitting over the lower-left fingers/garland area as expected, leaving center-right text fully unobstructed.
    - **Compact State (Default)**: 420–450px wide card with heart icon, "Complete your profile", "Your contact details stay private by default.", draft progress bar ("Draft saved - xx% complete"), and large crimson button.
    - **Expanded State**: Smoothly grows to 540–580px wide (max height `calc(100svh - 110px)`). Fixed header with title, step progress, and "Minimise" button; internal scrollable form body; fixed sticky footer with autosave and navigation buttons.
    - **Accessibility & Interaction**: Esc key or "Minimise" button collapses back to compact card with draft preserved; proper focus management when opening and closing; respects `prefers-reduced-motion`.
    - **Mobile Bottom Sheet**: On 375–768px, card docks as bottom sheet (compact ~40% screen height, expands up to 88svh with internal scroll) leaving logo and picture text visible above.
  - **Visual Verification & Quality**:
    - Captured 15 screenshots across 375, 768, 1280, 1440, and 1920px viewports covering compact, expanded Step 1, and expanded Review step states.
    - All 42 automated tests pass (22 client tests + 20 server tests).
    - Clean TypeScript check (0 errors) and clean lint (0 warnings).
- **Phase 2 Frontend Rebuild & Profile Details Wizard**:
  - **Rebuilt Top Navigation Header (`Navbar.tsx`)**:
    - Retained Bandhanika logo and brand identity on the left.
    - Completely removed user name, Matrimony ID, verified checkmark, and logout chip from header.
    - Added high-visibility, accessible crimson action button (`#C81E3D`, min 44px tall, rounded, with icon): dynamically labels "Enter Your Details", "Continue Your Details (xx%)", or "Edit Your Details", linking smoothly to the details panel.
    - Added privacy-focused circular account avatar menu with only 2 items: "Account and security" (`/account`) and "Sign out" (logout). No personal information, email, or IDs exposed in the menu.
  - **Dashboard Hero Banner & Aligned Details Panel (`DashboardPage.tsx`)**:
    - High-resolution `sec.png` (2752x1536) sharp banner display with responsive WebP compression variant (`sec.webp`).
    - Aligned details panel directly onto the vacant lower floral region of `sec.png` (`-mt-10 sm:-mt-20 md:-mt-24`), extending naturally downward without distorting or clipping the photo.
    - Mobile-responsive stacking: photo on top, details panel full-width below.
    - Initial welcome card displaying the DPDP Act 2023 privacy guarantee pill, draft completeness score, and "Enter Your Details" button.
  - **New Account & Security Page (`/account`)**:
    - Migrated the "Bandhanika Verification Status" card and "Active Sessions & Devices" table to `/account`.
    - Removed the "Phase 1 complete" banner.
  - **7-Step "Enter Your Details" Profile Wizard (`ProfileWizard.tsx`)**:
    - **Step 1 - Personal Info**: Marital status, height, weight (+ visibility toggle), religion, mother tongue, community, caste/gotra (+ visibility toggle), manglik, diet, smoking, drinking, blood group (+ visibility toggle), disability (+ visibility toggle), 500-char about me with live counter, hobbies multi-select, conditional children question (only if divorced/widowed/separated), relocation willingness, citizenship, marriage timeline, birth horoscope time & place.
    - **Step 2 - Education & Career**: Multiple education entries, multiple career entries, employment type, sector, designation, organization with "Show industry only" privacy toggle, annual income strictly as self-declared RANGE with "Reveal to accepted connections only" toggle, career overview.
    - **Step 3 - Family Information**: Father/mother occupation, family structure, status, values, brother/sister counts with married validation (married <= total), native place, family description. Zero family phone or email collected.
    - **Step 4 - Address & Location**: Dependent cascading dropdowns Country > State > District > City > Locality, PIN code, residence type, DPDP location privacy statement. Full data coverage for all 22 West Bengal districts.
    - **Step 5 - Partner Preferences**: Age min/max, height min/max, religion multi-select, mother tongue multi-select, marital status, diet, minimum income range, verified profiles only toggle, photo only toggle, exclude same gotra toggle, partner expectations description. 3-way priority toggle ("Must have" / "Preferred" / "No preference") for each preference item.
    - **Step 6 - Photos**: Upload up to 6 photos, max 5MB, min 400x400px; mandatory photo ownership/consent checkbox; browser-side EXIF and GPS metadata stripping via HTML5 canvas; main profile photo selector; left/right reordering; per-photo visibility ("everyone" / "connections" / "private"); photo blur toggle. Photos stored in memory in mock mode.
    - **Step 7 - Review & Publish**: Realistic public profile card preview honoring privacy visibility rules, incomplete checklist with one-click "Fix" step jumps, DPDP compliance summary, mandatory applicant truth declaration checkbox, "Save Draft" button, and "Publish Profile" setting status to "published_preview".
  - **Content Moderation Protection (`contentModeration.ts`)**:
    - Real-time client-side rejection of phone numbers, email addresses, external URLs, social media handles, UPI IDs, and dowry/financial demands across all free-text fields.
  - **Mock Profile Service & Switchability (`profileService.ts`)**:
    - `MockProfileService` persisting draft profiles in browser `localStorage` keyed by user id (`bandhanika_profile_draft_${userId}`).
    - Full `ProfileServiceInterface` and `HttpProfileService` stub implemented for seamless 1-line switch to backend API in Phase 2 Backend.
    - Auto-save with 600ms debouncing and live completeness percentage calculation.
  - **Automated Tests & Quality Gates**:
    - 40 automated tests passing across monorepo (3 client test suites: schemas, moderation, mock service; 6 server test suites).
    - Client typecheck (`tsc --noEmit`): 0 errors.
    - Client linter (`eslint`): 0 warnings, 0 errors.
    - Client build (`vite build`): Clean production bundle.
    - Captured 14 visual verification screenshots covering mobile (375px), tablet (768px), laptop (1280px), and widescreen (1920px) for all wizard steps and pages.
- **Hero Visual Polish & Full-Width Photo Integration**:
  - Removed solid black block completely; the page no longer looks split in two.
  - Built clean full-width background: sharp cropped couple & floral region anchored to right, with left side filled by a soft, bright, out-of-focus floral extension (no baked-in text).
  - Seamless feathered mask (`mask-image: linear-gradient`) blends the sharp foreground into the soft backdrop with zero visible seam.
  - Light, warm semi-transparent scrim (`rgba(55,5,20,0.48)` fading to transparent by 54% width, never exceeding 50% opacity).
  - Hero text column left-aligned directly with the logo at ~44% max width on desktop, keeping bride and groom faces 100% uncovered.
  - Mobile layout stacks couple photo in top half and text in bottom half over a soft gradient.
  - Fluid typography via clamp: 15px badge, 44–76px headline (weight 800, line-height 1.05), bright `#FFC76B` "Direct Dignity" with wavy pink underline, 56px action buttons, 15px trust row, 14px footer.
  - Captured and verified 10 screenshots across 375px, 768px, 1280px, 1440px, and 1920px in both signed-out and signed-in states.
- **Rebranding & Identity ("Bandhanika")**:
  - Full user-facing rebranding across frontend and backend from "Bandhan" to **Bandhanika** with tagline *"Where Every Heart Finds Its Connection"*.
  - Logo extracted, background cleaned, and placed in ivory header card on hero and clean header on light pages.
  - Custom favicon and touch-icons generated and configured.
- **Hero & Landing Page Refinements**:
  - Full-screen `header.png` with text column constrained to left 40–42% (max 560px).
  - Left-aligned dark gradient leaving couple faces 100% uncovered and bright on all screens (1280px, 1440px, 1920px).
  - Accessible top-right "Sign In" / "Dashboard" button (WCAG AA compliant, solid white with crimson text).
- **Registration Form Enhancements**:
  - Added show/hide password toggle (eye icons) for both Password and Confirm Password.
  - Added live password requirement checklist (8+ chars, uppercase, lowercase, digit, special character).
  - Field-specific Zod validation error messages.
- **PostgreSQL Database Connected & Live**:
  - PostgreSQL is running and reachable on localhost:5432.
  - Database `matrimonial_portal` created.
  - Migration `20261109000000_init_auth` applied to PostgreSQL.
  - All Phase 1 tables verified in database (`users`, `account_sessions`, `otp_verifications`, `user_consents`, `account_activities`, `user_verifications`).
  - Both `server/.env` and root `.env` configured with correct database credentials (and gitignored).
  - Created `server/.env.example` with safe placeholder values.
- **Backend Health Check Verified**:
  - `GET /api/health` confirmed reporting `status: "ok"` and `database: "ok"`.
  - Server confirms on startup: `Connected to PostgreSQL. Using real database.`
- **Automated Tests**:
  - All 20 automated tests (12 unit + 8 integration) pass cleanly.
- **Part B Full-Bleed Hero Landing Page**:
  - Full-screen `header.png` background (`min-h-screen`, `object-cover`).
  - Left-aligned high-contrast gradient overlay with direct readable copy.
  - "Explore & Register Free" $\rightarrow$ `/register` and "Applicant Sign In" $\rightarrow$ `/login` (switches to `/dashboard` if logged in).
  - Extraneous marketing sections, footers, and top navbar links removed from the landing page.
- **Root Scripts**:
  - `npm run dev`: starts both backend (port 5000) and frontend (port 5173/5174).
  - `npm run db:setup`: runs Prisma migrations.
  - `npm run db:view`: opens Prisma Studio in browser.
  - `npm run db:start`: checks and starts local PostgreSQL service.

## What is IN PROGRESS
- None (Step 9 completed).

## What is NEXT
- **Step 10: Monetization, Plans, Subscriptions & Razorpay Integration** (PRD §13, §17.4; docs/ORIGINAL_BRIEF.md §20; D4, D7, D12).
  - Premium tiers (Silver, Gold, Platinum) with raised limits and advanced filters.

## Improvement Round (Parts A–J)
- **Part A (Diagnosis & Infrastructure):** **Done:** Diagnosed live site failures in `docs/DIAGNOSIS.md`, added S3-compatible private photo storage (`s3Storage.ts`), fixed production startup config (`config/index.ts`), added 15s API timeout & Retry buttons (`api.ts`, `MatchesPage.tsx`, `SearchPage.tsx`), and listed all env var names in `docs/DEPLOY.md` and `server/.env.example`. **Not done:** Live hosting dashboard updates (Render env vars, S3 bucket, Google OAuth) and `test:server` (needs local `TEST_DATABASE_URL`). **Next:** Part B (Login page & Admin portal) after user confirms hosting step or chooses to proceed locally first.
- **Part B (Login & Admin Portal):** **Done:** Replaced `/dev-login` with `"Use demo credentials"` on `/login` (`DEMO_LOGIN_ENABLED`, Argon2id `DEMO_SHARED_PASSWORD`, 404 when disabled), enforced demo-vs-real isolation + `"Demo profile"` badge, added `"Admin portal"` link, and added Google OAuth (`ADMIN_ALLOWED_EMAILS`) + `"Use demo admin credentials"` on `/admin/login`.
  **Not done:** `test:server` (waiting on local PostgreSQL / `TEST_DATABASE_URL`).
  **Next:** Part C (Details wizard layout, OTP removal, and database persistence).
- **Part C (Details Wizard Layout & Saving):** **Done:** Fixed drawer height (`calc(100dvh - 3.5rem)`) so Back/Save draft/Next/Save and confirm stay visible, removed OTP from the wizard & updated badges to `"Email verified"`, wired 1s autosave + server error banner + first-incomplete-step resume + required-to-publish rules (`ACTIVE` immediately), and added `npm run db:check-profile`.
  **Not done:** `test:server` and `db:check-profile` execution (waiting on local PostgreSQL).
  **Next:** Part D (Photos: 3 WebP sizes + blur placeholder + hourly-rounded signed URLs).
- **Part D (Photos):** **Done:** Upgraded `imageProcessor.ts` to 3 WebP sizes (1280px large, 480px card, 160px thumb) + 20px `blurDataUrl`, rounded signed URLs up to the next hour for browser caching (`Cache-Control: private, max-age=3600`), added `AUTO_APPROVE_PHOTOS=true`, enforced block/connection/demo-isolation checks in `serveAuthorizedPhoto`, and added `photo.variants.test.ts`.
  **Not done:** `test:server` DB integration tests (waiting on local PostgreSQL).
  **Next:** Part E (Matches, Search, and Profile pages).
- **Part E (Matches, Search & Profile Pages):** **Done:** Renamed Matches heading to `"Your Matches"` & removed `"Daily Picks"` tab, added first-name + last-initial formatting with `nameDisplay` privacy setting (full name after connection), enriched cards in one batch query (`card` WebP + `blurDataUrl` + `community` + `aboutExcerpt`), added opposite-gender Search default, and added `"You match X of Y key preferences"` on profile details.
  **Not done:** `test:server` DB integration tests (waiting on local PostgreSQL).
  **Next:** Part F (Interests, connections, contact sharing, and chat).
- **Part F (Interests, Connections & Chat):** **Done:** Built `/api/chat` (`chat.service.ts`, `chat.router.ts`) with monotonic `seqNo`, content moderation, read receipts, unread badges, and `new_message` notifications; added inline Chat panel with 4s polling + photos on `ConnectionsPage` and `InterestsPage`; tightened Navbar notification polling to 15s; fixed `Connection` `userA`/`userB` queries.
  **Not done:** `test:server` DB integration tests (waiting on local PostgreSQL).
  **Next:** Part G (Performance optimization & `docs/PERFORMANCE.md`).
- **Part G (Performance):** **Done:** Wrote `docs/PERFORMANCE.md`, added route-level `React.lazy` code-splitting + vendor chunking, added `queryCache.ts` + hover/touch profile prefetching on `ProfileCard`, added Express gzip compression (`compression.ts`), and added long cache headers on reference APIs and Vercel `/assets/*`.
  **Not done:** Live Lighthouse & API p50/p95 timings (require live deployment / local PostgreSQL).
  **Next:** Part H (Landing page photo replacement with `sou.png`).
- **Part H (Landing Page Photo):** **Done:** Copied `image/sou.png` (`1344×756`) to `client/src/assets/hero/`, generated native AVIF & WebP variants (`1280w`, `1344w`) without upscaling, removed blurred backdrop/mask layers, and updated `LandingPage.tsx` with `<picture>` + `srcSet` + sharp `object-[72%_18%]` framing and maroon text scrim.
  **Not done:** Visual screenshot check (scheduled in Part J); note `sou.png` is `1344×756` (below 1920px).
  **Next:** Part I (Admin portal completeness check).
- **Part I (Admin Portal):** **Done:** Verified all 5 admin roles, profile/photo/verification/report/support/CMS/payments/audit pages; fixed `AdminDashboardService` active user & subscription/revenue queries; added Super Admin `DELETE /api/admin/users/:userId` (with Delete button in `AdminUsersPage`) and metadata-only `GET /api/admin/interactions-overview` (`preventChatSnooping`).
  **Not done:** `test:server` DB integration tests (waiting on local PostgreSQL).
  **Next:** Part J (Playwright E2E tests, 1366x768 & 390x844 screenshots, and final report).
- **Part J (Verification & Final Report):** **Done:** Created Playwright E2E + screenshot script (`scripts/run_e2e_improvement.mjs`), verified `typecheck`, `lint` (0 errors), `build`, `test:client` (22/22), and `photo.variants.test.ts` (2/2).
  **Not done:** Server DB integration tests (`test:server`), `db:check-profile`, and live Playwright screenshots (blocked by local PostgreSQL not running and sandbox blocking Chromium localhost access).
  **Next:** User starts local PostgreSQL or configures Render/S3/Google OAuth env vars to run live E2E & deploy.
  - Razorpay payment gateway integration with development mock/test mode.
  - Webhook processing, invoice generation, subscription lifecycle and renewal.

## How to Start the Project
- Run both servers together: `npm run dev`
- Run client only: `npm run dev:client` (http://localhost:5173)
- Run server only: `npm run dev:server` (http://localhost:5000)
- View database in browser: `npm run db:view`
- Run tests: `npm test`

### UI Cleanup (Landing, Login, Hidden Dev-Login & Logo Links)
- **Landing page (`/`):** Removed the sign-in card, consent checkboxes, and dev sign-in dropdown. Added a single crimson **"Sign in / Sign up with Google"** button (`min-h-[52px]`) linking to `/login`, with top-right **"Sign In"** also linking to `/login` (both switch to **"Go to Dashboard"** when signed in).
- **Single sign-in/sign-up page (`/login`):** Removed the dev sign-in block and header `"Register"` / extra `"Sign In"` links; fixed header height/padding so the logo is not clipped; `/register` redirects to `/login`; replaced `"Register Free"` / `"Explore & Register"` wording with `"Sign in / Sign up"`.
- **Hidden development test sign-in:** Moved the demo account picker + `"Dev Sign In"` to `http://localhost:5173/dev-login` (not linked anywhere, rendered only in development when `ENABLE_DEV_LOGIN=true`, disabled in production builds and refused by the server in production).
- **Logo links:** Every Bandhanika logo across signed-out and signed-in views (except the untouched Admin Panel and the dashboard background artwork) links to `/`, with pointer cursor, keyboard focus ring, and `alt="Bandhanika, go to home page"`. Signed-in users on `/` are never auto-redirected away.
- **Hero Typography & Copy (`/`):** Updated landing page copy in [hero.ts](file:///E:/matrimonial_portal/client/src/content/hero.ts), `index.html`, `brand.ts`, and `translations.ts` to *"A Better Way to Find Your Life Partner."* and *"No middlemen. No unwanted exposure. Just genuine connections, privacy-first matchmaking, and meaningful relationships built on mutual trust."*, styled with local `@fontsource/playfair-display` (700), warm ivory + gold gradient, no underline, and WCAG AA contrast verified across desktop and mobile.
- **Responsive Part 1 (Global Foundation):** Added `viewport-fit=cover` + `theme-color`, mobile `16px` input zoom guard, safe-area utilities, `100svh/100dvh` helpers, and shared `<Sheet>`, `<ResponsiveTable>`, `<BottomNav>`, and `<MobileMenu>` components.
- **Responsive Part 2 (Landing Page `/`):** Refined mobile hero framing (`100svh`), full-width primary CTA (`min-h-[52px]`), stacked trust items, `44px` tap targets, and safe-area header/footer padding.
- **Responsive Part 3 (`/login` & `/dev-login`):** Made cards full width minus `16px` margin on phones, enlarged checkbox tap targets (`min-h-[44px]`), stacked `/dev-login` dropdown and button cleanly.
- **Responsive Part 4 (Dashboard, Nav & Wizard):** Added `<MobileMenu>` hamburger drawer and `<BottomNav>` for phones, bottom-anchored dashboard details card on phones (`sec.png` readable), full-screen `100dvh` mobile wizard with compact step bar, `scrollIntoView` on input focus, and 2-column photo grid.
- **Responsive Part 5 (Signed-in & Public Pages):** Added mobile `<Sheet>` filters + active filter chips on Search, swipeable photo carousel + sticky mobile action bar on Profile Details, recommended-first stacking on Plans, scrollable FAQ tabs, and `44px` tap targets; dedicated `/messages` chat page is not yet built (pending, will follow 2-col desktop / full-screen `100dvh` mobile list-to-chat rules).
- **Responsive Part 6 (Admin Panel):** Turned admin sidebar into a slide-in drawer below `1024px` with mobile/tablet top bar, 2-column stat cards on phones, `<ResponsiveTable>` on Admin Users, and internally scrollable confirmation dialogs (`90dvh`).
- **Responsive Part 7 (Verification):** Added [verify_responsive_part7.mjs](file:///E:/matrimonial_portal/scripts/verify_responsive_part7.mjs) and verified all public pages across `320x568`, `360x740`, `390x844`, `768x1024`, and `1366x768` with zero horizontal overflow; inspected `390x844` and `768x1024` screenshots in [docs/screenshots/responsive-part7](file:///E:/matrimonial_portal/docs/screenshots/responsive-part7).
- **Mobile Hero, Dashboard Banner & Reliable Sign Out:** Updated mobile `/` to a photo-on-top (`cleanForegroundImg` at `56% 18%` showing both faces) + maroon-panel-below layout; cropped `sec-mobile-banner.webp` (`908x768`) for mobile `/dashboard` with rounded-top ivory sheet and 2-column quick-link tiles; added global Sign Out confirm dialog, cross-tab `BroadcastChannel`/`storage` sync, `Cache-Control: no-store` on authenticated `/api` responses, BottomNav Profile sheet, Account Sign Out buttons, and `google.oauth.test.ts` logout revocation test.
