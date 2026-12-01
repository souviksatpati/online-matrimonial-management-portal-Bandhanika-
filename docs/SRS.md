# Bandhanika — Software Requirements Specification (SRS)

**Version:** 1.0 (Step 1 Blueprint)  
**Sources of Truth:** `docs/PRD.md` (v1.1), `AGENTS.md` (D1–D12), `docs/ORIGINAL_BRIEF.md`, `docs/BUILD_PROMPTS.md`  
**Status Legend:**
- **DONE** — Built and working in the current codebase.
- **PLANNED (Step N)** — Scheduled for implementation in Step N (`docs/BUILD_PROMPTS.md`).
- **DEFERRED (Reason)** — Out of scope for this build; schema/interfaces kept ready where noted.

---

## 1. Functional Requirements by Module

### 1.1 Authentication & Account Access (`auth`)
| ID | Requirement | Status |
|---|---|---|
| FR-AUTH-01 | Applicant registration with Full Name, Email, Mobile, Password, Gender, DOB (18+), Profile-For, Terms & Privacy consent | **DONE** |
| FR-AUTH-02 | Random non-sequential `matrimony_id` generation (`MTR...`) and UUID primary keys | **DONE** |
| FR-AUTH-03 | Dual OTP verification for Email and Mobile (`verify-email`, `verify-mobile`, `resend-otp` with 60s cooldown & max 3 resends) | **DONE** |
| FR-AUTH-04 | Password login (Email/Mobile + Password) with Argon2id hashing and exponential lockout after 5 failed attempts | **DONE** |
| FR-AUTH-05 | Mobile OTP login (`login-otp/request`, `login-otp/verify`) with anti-enumeration responses | **DONE** |
| FR-AUTH-06 | Forgot password and reset password via verified OTP, revoking all active sessions on reset | **DONE** |
| FR-AUTH-07 | Stateful `HttpOnly`, `SameSite` cookie sessions, device/session list (`GET /sessions`), single/bulk session revocation | **DONE** |
| FR-AUTH-08 | Separate Admin login (`/admin`) with dedicated admin tables, strict password policy, and TOTP 2FA | **PLANNED (Step 7)** |
| FR-AUTH-09 | Optional applicant TOTP 2FA, new-device login email alert with "this wasn't me" revoke link, change password/email/mobile with re-verification, lost-mobile 72-hour recovery cooling-off | **PLANNED (Step 9)** |
| FR-AUTH-10 | Disposable email domain blocking and extra checks for VOIP/virtual mobile numbers; adaptive bot protection (Turnstile/hCaptcha) on suspicious traffic | **PLANNED (Step 9 / Step 12)** |
| FR-AUTH-11 | Google Sign-In (OAuth) | **DEFERRED** (Not needed for MVP; email/mobile OTP covers Indian onboarding without external OAuth dependency) |

### 1.2 Applicant Profile (`profile`)
| ID | Requirement | Status |
|---|---|---|
| FR-PROF-01 | 7-step "Enter Your Details" wizard UI on `/dashboard` (Personal, Education & Career, Family, Address, Partner Preferences, Photos, Review) with client-side moderation warnings & `MockProfileService` | **DONE** (Frontend only) |
| FR-PROF-02 | PostgreSQL persistence for `personal_details`, `education_details`, `career_details`, `family_details`, `user_addresses`, `partner_preferences`, `preference_values`, `privacy_settings`, `profile_horoscope_details` | **PLANNED (Step 2)** |
| FR-PROF-03 | Server-side Zod validation, conditional rules (children required if divorced/widowed/separated; married siblings <= total siblings), and free-text moderation (block phone, email, URL, handle, UPI, dowry words) | **PLANNED (Step 2)** |
| FR-PROF-04 | Per-field visibility (`everyone`, `connections_only`, `only_me`) enforced on the server; employer "industry only" toggle; income strictly as range with connection-only toggle | **PLANNED (Step 2)** |
| FR-PROF-05 | Column-level encryption for birth time & birth place (`profile_horoscope_details`) and family names | **PLANNED (Step 2)** |
| FR-PROF-06 | 9 profile statuses (`DRAFT`, `PENDING_VERIFICATION`, `PENDING_APPROVAL`, `APPROVED`, `ACTIVE`, `PAUSED`, `REJECTED`, `SUSPENDED`, `DELETED`) and configurable first-time manual admin approval toggle | **PLANNED (Step 2 / Step 7)** |
| FR-PROF-07 | Configurable minimum marriage-age rule (config flag: Option B allows 18+ registration, restricts men <21 from sending/receiving interests) | **PLANNED (Step 2 / Step 5)** |
| FR-PROF-08 | Profile completeness calculation on server (does not penalize omitting optional sensitive fields) | **PLANNED (Step 2)** |
| FR-PROF-09 | Pause, deactivate, "I found my match" outcome flow, data export, and scheduled deletion purge | **PLANNED (Step 9)** |
| FR-PROF-10 | Horoscope matching engine | **DEFERRED** (PRD §1.2: horoscope birth time/place stored encrypted for future module, matching deferred) |

### 1.3 Photos & Private Storage (`photos`)
| ID | Requirement | Status |
|---|---|---|
| FR-PHOT-01 | Client-side EXIF canvas stripping and upload UI in Wizard Step 6 | **DONE** (Mock in-memory) |
| FR-PHOT-02 | Storage interface with `LocalPrivateStorage` (non-public folder in dev) and S3-compatible stub (prod refuses local unless explicitly configured) | **PLANNED (Step 3)** |
| FR-PHOT-03 | Server-side validation (JPEG/PNG/WebP only, max 5 MB, min 400x400px, max 6 photos), `sharp` content verification, EXIF/GPS strip, WebP re-encode, thumbnail generation | **PLANNED (Step 3)** |
| FR-PHOT-04 | Perceptual hash (`pHash`) computation and cross-account duplicate flagging (flag + photo-verification prompt, never auto-ban) | **PLANNED (Step 3)** |
| FR-PHOT-05 | Photo states (`pending_scan`, `approved`, `rejected`, `quarantined`), automated scanner interface (dev stub routes to manual admin queue), and authorized short-lived signed serving URLs | **PLANNED (Step 3)** |
| FR-PHOT-06 | Per-photo visibility (`everyone`, `connections_only`, `private_gallery`), blur-until-connected toggle, reorder, set main, delete (removes files) | **PLANNED (Step 3)** |
| FR-PHOT-07 | Private-gallery photo-access requests (request, approve, deny, revoke, event log) | **PLANNED (Step 3)** |

### 1.4 Search & Matching (`search and matching`)
| ID | Requirement | Status |
|---|---|---|
| FR-SRCH-01 | Dedicated `search_profiles` read model containing only permitted search fields so private data never leaks | **PLANNED (Step 4)** |
| FR-SRCH-02 | Basic & advanced search filters, exact `matrimony_id` lookup, sorting, pagination (max depth cap), saved searches | **PLANNED (Step 4)** |
| FR-SRCH-03 | Server-side enforcement of `ACTIVE` status, blocks, `hidden_from_rules`, and viewer eligibility | **PLANNED (Step 4)** |
| FR-SRCH-04 | Configurable weighted preference-similarity match score (D10 starting weights) + `must-have` strict filters + two-way reciprocal check (never exposing B's preferences) | **PLANNED (Step 4)** |
| FR-SRCH-05 | Daily recommendations job (10–20/day), "Mutual matches", "Verified only", "With photo", "Recently active", "Newly joined", and private "Not interested" feedback | **PLANNED (Step 4)** |
| FR-SRCH-06 | Shortlist (with private note), Recently Viewed, and Who Viewed Me (reciprocal-visibility rule + 90-day retention) | **PLANNED (Step 4)** |
| FR-SRCH-07 | Anti-scraping controls (per-account/IP/device rate limits, lower caps for new/unverified accounts, bulk-access anomaly audit) | **PLANNED (Step 4)** |
| FR-SRCH-08 | Free-text keyword search across profiles | **DEFERRED** (PRD §5.5: deferred to prevent scraping and keyword abuse) |

### 1.5 Interests (`interests`)
| ID | Requirement | Status |
|---|---|---|
| FR-INT-01 | Send interest (checks both profiles `ACTIVE`, blocks, `hidden_from_rules`, marriage-age flag, duplicates, cooldowns, daily/pending limits) with optional 200-char moderated note | **PLANNED (Step 5)** |
| FR-INT-02 | Accept, Decline (neutral notice default + quiet decline option), Withdraw, and tabbed Sent/Received/Accepted/Declined/Withdrawn lists | **PLANNED (Step 5)** |
| FR-INT-03 | Transactional uniqueness (partial unique index on unordered active pair) so simultaneous interests create 1 connection, not 2 | **PLANNED (Step 5)** |
| FR-INT-04 | Configurable limits & cooldowns (unverified 5/day, Level 1+ 20/day, max 100 pending, inbound cap 30/day, 90d cooldown after decline/expire, 7d after withdraw) | **PLANNED (Step 5)** |
| FR-INT-05 | Scheduled expiry job (30-day default expiry, reminders at day 7 and 3 days before expiry) | **PLANNED (Step 5)** |
| FR-INT-06 | "Pause new interests" toggle and safer-contact filters (verified only, matches must-haves, photo only) | **PLANNED (Step 5 / Step 9)** |

### 1.6 Connections (`connections`)
| ID | Requirement | Status |
|---|---|---|
| FR-CONN-01 | Canonical `(user_a < user_b)` `connections` table created on interest acceptance, with `connection_history` audit trail | **PLANNED (Step 5)** |
| FR-CONN-02 | Connection lifecycle: `ACTIVE`, `BLOCKED`, `ENDED`, `EXPIRED`; end connection disables chat; profile pause/deletion handling | **PLANNED (Step 5)** |
| FR-CONN-03 | Accepting an interest NEVER auto-reveals phone or email | **PLANNED (Step 5)** |
| FR-CONN-04 | Per-field contact sharing (`phone`, `email`): request, approve/decline, optional expiry, revoke anytime, safe-meeting tips shown before first share | **PLANNED (Step 5)** |
| FR-CONN-05 | First-message control ("I will message first" / "Let them message first" with optional 72h timeout) | **PLANNED (Step 5 / Step 6)** |
| FR-CONN-06 | Masked / relay phone calling | **DEFERRED** (PRD §8.10 / D5: voice/audio/video calls excluded from this build) |

### 1.7 Chat (`chat`)
| ID | Requirement | Status |
|---|---|---|
| FR-CHAT-01 | 1-to-1 text chat (`TEXT` and `SYSTEM` message types; schema keeps `IMAGE`/`FILE`/`AUDIO` enum values ready) over Socket.IO + REST fallback | **PLANNED (Step 6)** |
| FR-CHAT-02 | Six server-side checks on every socket event & REST call: authenticated, both accounts active, `ACTIVE` connection, no block, conversation active, sender permitted | **PLANNED (Step 6)** |
| FR-CHAT-03 | Delivery & read receipts (`SENT`, `DELIVERED`, `READ`, `DELETED`), unread counts, message pagination, safety banner at start of every conversation | **PLANNED (Step 6)** |
| FR-CHAT-04 | Anti-fraud guardrails: mask phones/emails/UPI/handles/links in early messages (until contact sharing approved), scam-pattern warnings, unreplied message cap (e.g. 3) | **PLANNED (Step 6)** |
| FR-CHAT-05 | In-chat Block, End Connection, and Report (reporter explicitly selects recent messages to attach as evidence) | **PLANNED (Step 6)** |
| FR-CHAT-06 | Image/file attachments in chat, voice notes, audio calls, video calls | **DEFERRED** (D5: text-first build; voice/audio/video excluded; image type reserved in schema) |

### 1.8 Notifications (`notifications`)
| ID | Requirement | Status |
|---|---|---|
| FR-NOTIF-01 | In-app notifications bell, unread count, list, mark read / all read, delete, and per-event preferences (no sensitive data in previews) | **PLANNED (Step 5)** |
| FR-NOTIF-02 | Email channel (Nodemailer + local dev mailbox) with transactional alerts and optional daily/weekly digests + unsubscribe | **PLANNED (Step 9)** |
| FR-NOTIF-03 | SMS provider interface with dev mock (codes shown ONLY when `NODE_ENV=development`); WhatsApp interface stub only | **DONE (OTP dev mock)** / **PLANNED (Step 9)** |
| FR-NOTIF-04 | Quiet hours, frequency caps, and delivery logs (`notification_delivery_logs`) | **PLANNED (Step 9)** |
| FR-NOTIF-05 | Native mobile push notifications & live WhatsApp Business sending | **DEFERRED** (No native mobile app in build; WhatsApp requires business template approval) |

### 1.9 Safety, Moderation & Admin Panel (`safety and admin`)
| ID | Requirement | Status |
|---|---|---|
| FR-SAFE-01 | Block/unblock users (private, hides both users from search/recommendations/interests/chat) | **PLANNED (Step 6)** |
| FR-SAFE-02 | Report user/conversation (8 categories, optional evidence attachment, honest statuses: `Received`, `Under review`, `Action taken`, `No action`, `Closed`) | **PLANNED (Step 6)** |
| FR-SAFE-03 | Admin Portal (`/admin`) with 5 RBAC roles (`Super Admin`, `Profile Verification Admin`, `Customer Support Admin`, `Payment Admin`, `Content Moderator`) | **PLANNED (Step 7)** |
| FR-SAFE-04 | Operational dashboard, profile approval queue, photo moderation queue, report queue, suspend/restore/ban (2 reviewers for permanent ban), 1 appeal per user | **PLANNED (Step 7)** |
| FR-SAFE-05 | Automated enforcement thresholds job (e.g. >=3 fake reports in 7d -> auto-hide; >=5 distinct blocks in 7d -> throttle) | **PLANNED (Step 7)** |
| FR-SAFE-06 | Support tickets, Grievance Officer contact settings, CMS (FAQs, pages, announcements, consented success stories), and configurable system settings (matching weights, limits, approval toggle) | **PLANNED (Step 7)** |
| FR-SAFE-07 | Append-only `admin_audit_logs` and `moderation_actions`; strict rule that admins NEVER read chats unless attached as report evidence and NEVER edit applicant profile content | **PLANNED (Step 7)** |

### 1.10 Verification (`verification`)
| ID | Requirement | Status |
|---|---|---|
| FR-VER-01 | Level 0 (Registered) and Level 1 (`Contact verified` — email + mobile OTP) | **DONE** |
| FR-VER-02 | Level 2 (`Photo verified` — selfie liveness / dev manual verification queue) and Level 3 (`ID verified` — consent-based DigiLocker / dev manual queue) | **PLANNED (Step 8)** |
| FR-VER-03 | Honest badges stating exact verification; never store Aadhaar numbers; delete verification selfies/docs after decision per retention config; re-verification on mobile change or expiry (24m); appeals | **PLANNED (Step 8)** |
| FR-VER-04 | Level 4 (`Work email verified`) | **DEFERRED** (PRD §4.4: planned for post-launch enhancement) |

### 1.11 Family Delegates (`family delegates`)
| ID | Requirement | Status |
|---|---|---|
| FR-DEL-01 | Relative-created profile starts in `PENDING_OWNER_CONSENT` and stays unpublished until adult owner verifies own mobile and confirms | **PLANNED (Step 8)** |
| FR-DEL-02 | Owner invites delegate with OTP sent to owner's verified mobile; scoped access (`view_only`, `edit_profile`, `respond_to_interests`; messaging off by default) | **PLANNED (Step 8)** |
| FR-DEL-03 | Delegate actions/messages labelled ("Sent by family member"); delegates cannot change credentials, export data, or delete account; owner can revoke immediately | **PLANNED (Step 8)** |

### 1.12 Membership & Payments (`membership and payments`)
| ID | Requirement | Status |
|---|---|---|
| FR-PAY-01 | Editable `membership_plans` & `entitlements` (Free, Silver, Gold, Platinum) controlling limits/filters/featured placement/priority support (never gating basic chat or safety) | **PLANNED (Step 10)** |
| FR-PAY-02 | Razorpay checkout, server-side signature verification, idempotent webhook handler (`payment_webhook_events`), invoices (PDF), refunds, expiry job, dev mock gateway | **PLANNED (Step 10)** |

### 1.13 Public Site & Trust (`public site`)
| ID | Requirement | Status |
|---|---|---|
| FR-PUB-01 | Full-bleed hero landing page (`/`) with Bandhanika branding, working Register/Sign In CTAs | **DONE** |
| FR-PUB-02 | Public pages: About Us, How It Works, Plans, Consented Success Stories, Contact Us (creates support ticket), FAQ, Privacy Policy, Terms, Safety Center, Grievance Officer | **PLANNED (Step 11)** |
| FR-PUB-03 | Honest trust badges on landing page (remove any "100%" / "fake-free" claims) + i18n scaffolding (English + Hindi/Bengali ready) | **PLANNED (Step 11)** |

---

## 2. Non-Functional Requirements (`security` & Quality)

| ID | Category | Requirement | Status |
|---|---|---|---|
| NFR-SEC-01 | Auth & Passwords | Argon2id password hashing; `HttpOnly`, `SameSite`, `Secure` (prod) cookies; CSRF protection; no sensitive data in logs | **DONE** |
| NFR-SEC-02 | Input & IDOR | Zod validation on all server inputs; parameterized Prisma queries; server-side ownership/IDOR checks on every endpoint | **DONE (Auth)** / **PLANNED (Steps 2–12)** |
| NFR-SEC-03 | Environment Guard | Server refuses to start in production (`NODE_ENV=production`) if any mock (devDb, mock SMS/OTP, local photo storage, mock Razorpay) is enabled; seed scripts refuse prod | **DONE (devDb)** / **PLANNED (Steps 3, 4, 10)** |
| NFR-SEC-04 | Security Audit | CSP headers, dependency & secret scans, full-module IDOR test suite, k6 load tests, pg_dump backup & restore drill | **PLANNED (Step 12)** |
| NFR-PERF-01 | Performance | LCP < 2.5s on 4G Android; API p95 < 500ms; paginated queries; Redis/BullMQ for async jobs (expiry, digests, cleanup) | **PLANNED (Steps 4–12)** |
| NFR-A11Y-01 | Accessibility & SEO | WCAG 2.2 AA contrast, keyboard focus & `prefers-reduced-motion`; marketing pages indexable; profile pages `noindex` | **DONE (Shell)** / **PLANNED (Step 11)** |
| NFR-REL-01 | Availability & DR | RPO 15 minutes, RTO 4 hours; graceful error handling without raw DB errors | **PLANNED (Step 12)** |
| NFR-LEG-01 | Legal (India) | DPDP Act 2023 versioned consents, data export & deletion purge, Dowry Prohibition Act text filtering, TRAI DLT readiness | **DONE (Consent)** / **PLANNED (Steps 2, 9, 11, 12)** |
