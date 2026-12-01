# Bandhanika: Step-by-Step Build Prompts for Antigravity

Version 1.0, 29 November 2026. Paste the prompts into Antigravity **in order**. Each step is one working session.

## How to use this file

1. Save this file in your project as `docs/BUILD_PROMPTS.md`. Also save the ChatGPT brief as `docs/ORIGINAL_BRIEF.md` and the v1.1 spec as `docs/PRD.md`.
2. Paste **Step 0** once. It makes Antigravity save the project rules in `AGENTS.md`, so you don't repeat them.
3. Then paste Step 1, 2, 3 and so on, one at a time. Do not skip ahead. After each step, do the "Your check" at the end of it, and only then move on.
4. After each step, copy the whole project folder as a backup or ask the agent to make a git commit.
5. If your quota ends mid-step, use the **Resume prompt** at the bottom. If something breaks, use the **Debug prompt**.

## What this plan changes from the ChatGPT brief (decisions made for you)

You can change any of these before you start. Tell me and I'll adjust the prompts.

| # | Decision | Why |
|---|---|---|
| 1 | Keep your existing stack: React + **TypeScript** + Vite + Tailwind, Express + TypeScript, Prisma, PostgreSQL, Socket.IO. The brief says plain JavaScript (`App.jsx`). | Rewriting would break what already works. |
| 2 | No separate "Bride / Groom / Parent" account types. Everyone has one applicant account, and gender is a profile field. A parent helps through a "family delegate" with the owner's consent. | Simpler, safer and matches the v1.1 spec. |
| 3 | The admin panel IS now in scope (Step 7), with the 5 admin roles from the brief. | Reports and fake profiles need a human handler. This replaces "no admin portal" in v1.0. |
| 4 | Free core stays free: search, interests with limits, mutual-consent chat and all safety features. Paid plans add higher limits, advanced filters, featured placement and priority support. | Keeps your main differentiator. Changeable in Step 10. |
| 5 | Voice messages, audio calls and video calls are deferred. Chat is text first. Image sharing is an optional later extra. | They are expensive and risky to build, and not needed to launch. |
| 6 | The trust badges on the landing page ("100% Verified Contacts", "DPDP Act 2023 Compliant", "No Fake or Broker Profiles") get reworded in Step 11 to claims you can truthfully make. | Wrong claims are a legal and trust risk. |
| 7 | Every external service (SMS, email, photo storage, Razorpay) gets a safe development mode first. Real keys are added later through the `.env` file. | You can build and test with no paid accounts. |

---

## STEP 0: Master context (paste once, this becomes AGENTS.md)

```text
You are the lead engineer for BANDHANIKA, an India-focused online matrimonial portal.

FIRST TASK (no code): save this entire message as AGENTS.md in the project root (it must stay under 12,000 characters).
Then reply with ONLY: (a) a 10-line summary of the project, (b) the decisions D1 to D12 as you understand them,
(c) any contradiction you find between AGENTS.md, docs/PRD.md and docs/ORIGINAL_BRIEF.md. Do not write code.

# ABOUT ME
I am a prompt engineer, NOT a developer. I do not know backend, databases or APIs. You do all technical work yourself.
Use plain simple language. Explain each step in 5 lines or fewer ("what we built, why, how to test"). If I must do something
manually, give me ONE step at a time with exact text to copy, then wait for "done".

# PROJECT
Folder: E:\matrimonial_portal (client/ = React + TypeScript + Vite + Tailwind, server/ = Express + TypeScript + Prisma + PostgreSQL,
docs/, image/). Local PostgreSQL is installed and running. Brand: "Bandhanika", tagline "Where Every Heart Finds Its Connection".
ALREADY BUILT AND WORKING (preserve it, do not restyle it unless asked): landing page with full-photo hero; register with email and
mobile OTP; login (password and mobile OTP); sessions; dashboard with a full-screen sec.png and an "Enter Your Details" card that
opens a 7-step wizard (frontend only, uses MockProfileService); /account page; automated tests.
NOT BUILT YET: everything else.

# SOURCES OF TRUTH (if they disagree, the higher one wins)
1. docs/PRD.md (v1.1 spec: privacy, trust and safety, business rules, security, legal).
2. The decisions in this file.
3. docs/ORIGINAL_BRIEF.md (a ChatGPT master brief; use it for extra detail on admin roles, payments, table list and API list).

# DECISIONS
D1 Stack: keep React + TypeScript + Vite + Tailwind, Express + TypeScript, Prisma, PostgreSQL, Socket.IO, Zod, React Hook Form. No stack changes.
D2 One applicant account type. Gender is a profile field. No separate Bride/Groom roles. A parent or relative helps through a
   "family delegate" who needs the adult owner's consent (PRD 2.3). Admin roles are separate: Super Admin, Profile Verification Admin,
   Customer Support Admin, Payment Admin, Content Moderator.
D3 Admin panel is in scope (Step 7). Admins can NEVER read chats unless a user submitted them as report evidence. Only verification
   admins see verification documents. Every admin action is written to an append-only audit log.
D4 Free core stays free: search, interests (with limits), mutual-consent chat and all safety features. Paid plans only raise limits,
   add advanced filters, featured placement and priority support. No dark patterns.
D5 Voice messages, audio calls and video calls are NOT part of this build. Chat is text first; message types are stored so images
   can be added later.
D6 Never show a badge or claim that is not truly earned. A badge states exactly what was verified. No "100% verified", no "fake-free" claims.
D7 Every external service has a safe development mode: email through a local dev mailbox, SMS/OTP through a mock that shows codes
   ONLY when NODE_ENV=development, photo storage in a local PRIVATE folder behind a storage interface, Razorpay in test mode.
   Real keys come only from .env. Never invent keys. The server must refuse to start in production with any mock enabled.
D8 Database: use my local PostgreSQL via Prisma migrations only. Never reset, drop or wipe the database without asking me first.
   Back up before risky migrations. Use a SEPARATE test database for tests. Seed data (fake people) is for development only
   and must be impossible to run in production.
D9 Profile statuses: DRAFT, PENDING_VERIFICATION, PENDING_APPROVAL, APPROVED, ACTIVE, PAUSED, REJECTED, SUSPENDED, DELETED.
   Manual admin approval before a first-time profile goes live is a configurable setting.
D10 Match score is a configurable weighted preference-similarity score (starting weights: age 20, location 15, education 15,
   marital status 15, religion/community 10, lifestyle 10, height 5, other 10). Must-have preferences are strict filters. Matching is
   two-way (reciprocal). The UI says "preference similarity, not guaranteed compatibility". Never expose another user's preferences.
D11 Legal and privacy (Indian context): DPDP Act principles, grievance officer, no dowry content, never store Aadhaar numbers or
   identity document images longer than needed, minimum marriage age rule controlled by a config flag, consent records versioned.
D12 Limits, expiry times, thresholds and plan benefits come from configuration or database tables, never hard-coded.

# NON-NEGOTIABLE RULES
- Every permission and privacy rule is enforced on the SERVER. Never trust the UI. Users must never reach another person's data,
  chat, photo or document by changing an ID in a URL or request (test this for every module).
- Never log passwords, OTPs, tokens, message bodies or personal data. Never show raw database or server errors to users.
- Passwords: Argon2id. Cookies: HttpOnly, SameSite, Secure in production. Validate all input with Zod on the server.
- Use database transactions and unique constraints where several changes must succeed together.
- Private files are served only through authorised, expiring links. Strip photo metadata. Validate file type, size and dimensions.
- Preserve existing working features. Smallest necessary changes. Do not redesign finished pages unless asked.
- Do not add libraries that are not needed. Do not put everything in one file. Keep the folder structure in docs/PRD.md Section 20 and extend it.

# HOW EVERY STEP IS DONE
1. Read the sections the step names (docs/PRD.md, docs/ORIGINAL_BRIEF.md, docs/BUILD_PROMPTS.md).
2. Give a plan of at most 12 lines, then build. Stop and ask me only if you are blocked or a real decision is needed.
3. Build a complete working slice: database migration + backend API + frontend screens + tests. No fake buttons: every button must work.
4. Run type-check, lint, build and all tests. Fix failures. If the same error happens twice, STOP and explain it in plain words. No retry loops.
5. Update docs/PROGRESS.md, docs/API_DOCUMENTATION.md and docs/ER_DIAGRAM.md (Mermaid) for what you built.
6. Give me a short manual test script (exact clicks) and then the final report: what was built, how to run it, what is still pending.
7. Be concise to save my limited quota. Check that PostgreSQL is running BEFORE any test that needs it.

# PERMISSIONS
I have turned on auto-approve. Do not ask permission for routine work (editing project files, installing project packages, running
tests, running the dev servers, running Prisma migrations on the development database). Stop and ask BEFORE: deleting files or folders
outside this project, rm -rf / Remove-Item -Recurse / rmdir /s / format / git push --force, dropping or resetting the database,
global installs, changing system settings, or sending project data to any external service.
```

**Your check:** open `AGENTS.md` in the project and confirm it exists. Read the agent's list of contradictions and tell me anything you don't understand.

---

## STEP 1: Blueprint documents (no code)

```text
Follow AGENTS.md. STEP 1: write the project blueprint documents. Do NOT write application code or change the database.
Read: docs/PRD.md (all), docs/ORIGINAL_BRIEF.md (all), AGENTS.md, and look at the current code and Prisma schema.

Create these files in docs/:
1. SRS.md: functional and non-functional requirements, grouped by module (auth, profile, photos, search and matching, interests,
   connections, chat, notifications, safety and admin, verification, family delegates, membership and payments, public site, security).
   Mark each item as DONE (already built), PLANNED (step number) or DEFERRED (with reason).
2. ROLES_PERMISSIONS.md: a matrix of applicant, family delegate, and the 5 admin roles against every module action.
3. WORKFLOWS.md: step-by-step flows for registration, profile publication, matching, interest to connection to chat, report handling,
   verification, payment, and account deletion. Include the edge cases from docs/ORIGINAL_BRIEF.md section 23 and what the system does in each.
4. ARCHITECTURE.md: a Mermaid system architecture diagram (browser, React app, Express API, Socket.IO, PostgreSQL, private file storage,
   email/SMS providers, Razorpay, background jobs) and a security architecture section.
5. ER_DIAGRAM.md: a complete Mermaid ER diagram of ALL planned tables (use docs/ORIGINAL_BRIEF.md section 19 as a start, then add what the
   PRD v1.1 needs: moderation tables, contact-share requests, photo-access requests, hidden-from rules, entitlements, consent records,
   report status history, risk scores, profile outcomes). Show primary keys, foreign keys and cardinalities. Mark which tables already
   exist and which step creates the rest. Add a short plain-language description of every table.
6. API_DOCUMENTATION.md: every planned endpoint with method, path, request body, response body, validation, who may call it, and error
   responses. Mark each with the step that builds it. Existing endpoints must match the real code.
7. DECISION_LOG.md: a table "ChatGPT brief versus PRD v1.1 versus our decision", covering every conflict (for example roles, calls, plans
   gating communication, admin scope, JavaScript versus TypeScript).
8. ROADMAP.md: the build order Steps 2 to 12 from docs/BUILD_PROMPTS.md with what each step delivers and its main risks.
At the end of DECISION_LOG.md add "Decisions I need from you" (a short list of plain-language questions with your recommendation).
Update docs/PROGRESS.md. Final report: list the files and the questions. Then STOP and wait for my answers.
```

**Your check:** read `DECISION_LOG.md` and answer the questions at the end. Important ones: marriage-age option, whether first-time profiles need admin approval, and plan limits.

---

## STEP 2: Profile data backend (connect the wizard to PostgreSQL)

```text
Follow AGENTS.md. STEP 2: save the "Enter Your Details" wizard data in PostgreSQL.
Read: docs/PRD.md Sections 3 (Steps 2 to 8 and the v1.1 additions), 4, 12, 14, 16, 17; docs/ER_DIAGRAM.md; the current wizard code in
client/src/features/profile/.

Build:
- DATABASE (Prisma migration): profiles, personal details (all Step 1 fields including the v1.1 ones), education records (many),
  career records (many), family details, lifestyle, partner preferences with a Must have / Preferred / No preference mark per field
  (use child tables for multi-select values), per-field visibility settings (Everyone / Connections only / Only me), profile status
  (D9), completeness score, created-by/family-managed fields, timestamps. Add indexes and check constraints (age range, height range, married <= total siblings).
  Encrypt birth time and birth place at column level with a key from .env. Never store passport, visa or Aadhaar numbers.
- API: GET/PUT /api/profile and per-step save endpoints, GET /api/profile/completeness, POST /api/profile/publish, GET /api/reference-data
  (religion, languages, education, occupation, location lists), plus a location endpoint (Country > State > District > City).
  All Zod validation on the server (share schemas with the client where possible), conditional rules (children required if divorced,
  widowed or separated), free-text rules (block phone numbers, emails, links, social handles, UPI IDs and dowry words), the minimum-age
  rule behind a config flag, and server-side completeness calculation. Only the owner can read or edit their own profile.
- PUBLISH: runs checks, then sets status by the configurable approval setting (PENDING_APPROVAL or ACTIVE). Never claim "verified".
- FRONTEND: replace MockProfileService with HttpProfileService (a one-line switch), keep autosave and drafts, show server errors per field,
  show status and completeness on the dashboard card. Keep the current design.
- TESTS: validation, conditional rules, ownership (user A cannot read or write user B's profile), draft resume, publish, visibility defaults.
Do not build photos, search or anything else yet.
```

**Your check:** fill the wizard, close the browser, sign in again and confirm the details are still there. Open Prisma Studio (`npm run db:view`) and look at the new tables.

---

## STEP 3: Photos and private storage

```text
Follow AGENTS.md. STEP 3: photos and private file storage.
Read: docs/PRD.md Step 7 and 7 additions, Sections 12.7, 14, 17; docs/ER_DIAGRAM.md; the photo step in the wizard.

Build:
- STORAGE: a storage interface with a LocalPrivateStorage for development (a private folder that is NEVER served as static files)
  and a stub for S3-compatible storage later. Production must refuse local storage unless explicitly configured.
- UPLOAD API: accept JPEG, PNG, WebP only, max 5 MB, minimum 400x400, max 6 photos. Use sharp to validate real image content (not only
  the file extension), strip EXIF/GPS, re-encode to WebP, make a thumbnail, compute a perceptual hash and save it. Reject ID-card-like or
  tiny images where detectable. Require the consent/rights checkbox on the server.
- STATES: pending_scan, approved, rejected, quarantined. Put an automated-scan interface in place with a development stub; when no real
  scanner is configured, every new photo goes to "pending manual review" for the admin queue (built in Step 7). Never claim scanning happened when it did not.
- SERVING: photos are delivered only through an authorised endpoint with short-lived signed links, checking the viewer's rights:
  visibility per photo (all / connections only / private gallery), the optional blur-until-connected setting, block rules, and the
  owner's own access. Do not expose file paths or directory listings.
- PHOTO ACCESS REQUESTS: request, approve, deny, revoke, and log events.
- DUPLICATE CHECK: flag profiles whose photo hash matches another account (flag only, no automatic ban).
- ACTIONS: reorder, set main, delete (remove the stored files too).
- FRONTEND: connect wizard Step 6 to these APIs with real preview, upload progress, errors, and visibility controls.
- TESTS using small generated fake images: invalid type, oversized, fake extension, EXIF removed, unauthorised access by changing an ID,
  expired link, visibility rules, delete removes the file.
```

**Your check:** upload a photo, confirm it shows in the wizard, then try opening its link while signed out. It must fail.

---

## STEP 4: Search, matching, shortlist and profile views

```text
Follow AGENTS.md. STEP 4: search, recommendations, shortlist and profile views.
Read: docs/PRD.md Sections 5 (5.5, 5.6), 6 (6.4 to 6.6), 7, 12.6, 14.6; docs/ORIGINAL_BRIEF.md sections 8, 9, 10.

Build:
- READ MODEL: a search table or view containing only fields that may appear in search, with indexes. Search must never leak private fields.
- SEARCH API: basic and advanced filters (age, height, marital status, religion, community, mother tongue, education, occupation, income range,
  location, diet, verified only, with photo, recently active, newly joined), exact Matrimony ID lookup, sorting, pagination (maximum depth), filter reset.
  Respect blocks, "hide my profile from" rules, status ACTIVE only, and the viewer's own gender or preference settings.
- ANTI-SCRAPING: per-account/IP/device rate limits, lower limits for new and unverified accounts, no sequential IDs, audit log of unusual bulk access.
- MATCHING: configurable weights stored in a settings table (D10), must-have filters, two-way (reciprocal) check, match percentage with a short
  explanation of which criteria matched (never reveal the other person's preferences), daily recommendations job (10 to 20 per day),
  Latest, Recently Joined, Verified, Recently Active lists, "Not interested" feedback.
- SHORTLIST: add/remove, no duplicates, list. PROFILE VIEWS: record views, "recently visited", and "who viewed me" under the reciprocal-visibility rule.
- FRONTEND PAGES: Recommended Matches, Search with Advanced Filters, Profile Details page (respecting visibility), Shortlist, Recently Viewed,
  Who Viewed Me. Responsive profile cards, empty and loading states.
- DEV SEED: a clearly marked development-only script that creates about 60 FAKE profiles with generated photos so the pages can be tested.
  It must refuse to run in production.
- TESTS: filters, match score maths, reciprocal rule, privacy (private fields never returned), blocked and hidden users, rate limits, pagination.
```

**Your check:** run the seed script, sign in, search with different filters and open a profile. Confirm hidden or private fields do not appear.

---

## STEP 5: Interests, connections and in-app notifications

```text
Follow AGENTS.md. STEP 5: interests, connections and in-app notifications.
Read: docs/PRD.md Sections 8 (8.6 to 8.10), 11, 12, 16; docs/ORIGINAL_BRIEF.md sections 11, 12, 14, 23; docs/ER_DIAGRAM.md.

Build:
- DATABASE: interests (statuses PENDING, ACCEPTED, DECLINED, WITHDRAWN, EXPIRED; expires_at; optional note; cooldown_until),
  connections (ACTIVE, BLOCKED, ENDED, EXPIRED) with a canonical user pair and a unique constraint, connection_history,
  contact_share_requests, notifications, notification_preferences, entitlements (starting free-plan limits).
- INTEREST API: send (validate both profiles are ACTIVE, blocks, hidden-from rules, minimum-age rule, duplicate pending request, cooldowns,
  daily and pending limits read from entitlements/config), optional 200-character note with the content filter, accept, decline (neutral notice
  by default, quiet option), withdraw, lists (sent, received, pending, accepted, declined, withdrawn). Use transactions and a unique partial
  index so two people sending interest to each other at the same moment becomes ONE connection, not two.
- EXPIRY JOB: pending requests expire after 30 days (configurable) with reminders at day 7 and 3 days before expiry. Use a background job runner.
- CONNECTIONS: created on accept, both users notified, end connection, history, effects of blocking, profile pause, suspension or deletion.
  First-message control settings. NEVER reveal phone or email on accept.
- CONTACT SHARING: request, approve or decline per field, optional expiry, revoke, event log, safe-meeting tips shown first.
- NOTIFICATIONS (in-app only in this step): events for interest received, accepted, declined, expiring soon, connection ended, contact-share request;
  bell with unread count, list, mark read, mark all read, delete, preferences. Notification text must not contain sensitive details.
- FRONTEND PAGES: Interests Sent and Received (tabs and statuses), Connections, Notifications, a Send Interest action on profile cards and profile pages,
  clear messages when a limit is reached or a cooldown applies.
- TESTS: every status change, duplicate and simultaneous requests, limits, cooldowns, expiry, blocked user, ownership checks, contact sharing, notification privacy.
```

**Your check:** with two test accounts, send an interest, accept it, and confirm both see the connection and that no phone number appears.

---

## STEP 6: Real-time chat

```text
Follow AGENTS.md. STEP 6: real-time messaging between accepted connections.
Read: docs/PRD.md Sections 8.9, 9 (including 9.5), 10; docs/ORIGINAL_BRIEF.md section 13; docs/ER_DIAGRAM.md.
Scope: TEXT and SYSTEM messages only (D5). Keep the schema ready for IMAGE, FILE and AUDIO types, but do not build them.

Build:
- DATABASE: conversations, conversation_members, messages (type, status SENT / DELIVERED / READ / DELETED), message_read_receipts, blocked_users, reports
  (reason, optional user-submitted evidence messages), report_status_history.
- SERVER: Socket.IO authenticated with the existing session cookie. A conversation is created when a connection becomes ACTIVE. On EVERY socket event and
  REST call verify: the user is a member of the conversation, the connection is ACTIVE, neither user blocked the other. Message validation and length
  limits, persistence in PostgreSQL, delivery and read receipts, unread counts, message pagination, reconnection handling, rate limits, offline users get an in-app notification.
- GUARDRAILS (PRD 9.5): mask phone numbers, emails, UPI IDs, social handles and links in early messages until contact sharing is approved;
  scam-pattern warnings (money, gift card, visa fee, crypto); unreplied-message cap; first-message control; a safety banner at the start of each conversation.
- BLOCK AND REPORT: block and unblock, report from a conversation (reasons list) with the reporter choosing which recent messages to attach.
  Reports go to a queue that Step 7 will handle. Reporter sees honest statuses only.
- FRONTEND: Messages page with an inbox and conversation view, mobile layout (list then chat), message states, unread badges, online status toggle,
  block, report, and end-connection actions. Keep the design consistent with the rest of the app.
- TESTS: unauthorised access by changing conversation and message IDs, non-members, ended or blocked connections, persistence, receipts, masking, rate limits,
  socket authentication failure, reconnection.
```

**Your check:** open two browsers (or one normal and one private window), sign in as the two connected users and chat. Then try opening someone else's conversation link. It must fail.

---

## STEP 7: Admin panel and trust and safety

```text
Follow AGENTS.md. STEP 7: the admin panel and the trust-and-safety system.
Read: docs/PRD.md Sections 10 (10.3 to 10.5), 17.6, 18.1, 4.5; docs/ORIGINAL_BRIEF.md sections 4 (admin roles) and 16; docs/ROLES_PERMISSIONS.md.

Build:
- ADMIN AUTH: a separate admin login at /admin with its own tables (admin_users, admin_roles, admin_permissions), never the applicant login.
  Strong password rules, session timeout, login audit, TOTP two-factor required for admins (development bypass only in development).
- RBAC for 5 roles: Super Admin, Profile Verification Admin, Customer Support Admin, Payment Admin, Content Moderator. Permissions enforced on the SERVER per endpoint.
  Admins can NEVER read chat messages except evidence attached to a report, and only the Verification Admin sees verification documents.
- DASHBOARD: counts (users, active, pending profiles, verified, rejected, interests, connections, conversations, subscriptions, revenue, pending reports).
- MODERATION: user list and search, profile review queue (approve, reject with reason, request corrections), photo moderation queue (from Step 3),
  suspend, restore, ban (two reviewers for permanent bans), appeals. Admins cannot edit applicant profile content.
- REPORTS: queue with category, evidence, history; actions logged in moderation_actions; honest status updates to the reporter; enforcement thresholds
  from PRD 10.4 run as a background job and are configurable.
- SUPPORT: tickets (create from the applicant Help page, assign, reply, status, close). Grievance officer contact setting.
- CMS: FAQs, pages, banners, announcements, success stories (publish only with the user's recorded consent), system settings (matching weights, limits, approval toggle).
- AUDIT LOGS: append-only table for every admin action with actor, target, reason and time. A viewer page for Super Admin.
- FRONTEND: admin layout with a sidebar, tables with search, filter and pagination, review screens, confirmation dialogs for destructive actions. Responsive.
- DEV SEED: one development-only Super Admin created by a script with a password I choose (never hard-coded).
- TESTS: a permission matrix test for every role and endpoint, 403 for wrong roles, audit log written for each action, thresholds, chat-access restriction.
```

**Your check:** sign in at `/admin`, approve a pending profile, review a photo, handle a test report, and confirm the audit log shows each action.

---

## STEP 8: Verification and family-managed profiles

```text
Follow AGENTS.md. STEP 8: verification tiers and family delegates.
Read: docs/PRD.md Sections 2.3, 4.4, 12.9, 17; docs/ORIGINAL_BRIEF.md Steps 8 and section 4 (Parent / Family Member).

Build:
- VERIFICATION: level 1 contact verified (exists), level 2 photo verification, level 3 optional ID verification, level 4 later. Use a provider
  interface. In development, level 2 and 3 use a manual review queue for the Profile Verification Admin (live selfie or document uploaded to PRIVATE storage).
  Store only the result, document type and match result; delete the files after the decision according to a configurable retention period. Never store Aadhaar numbers.
  Badges say exactly what was verified. Re-verification after a mobile number change and after a configurable period. Appeals. A "Verified only" filter already
  exists in search; make it use these levels.
- DELEGATES: a person creates a profile for a relative (the profile stays PENDING_OWNER_CONSENT and unpublished until the adult owner verifies their own
  mobile and confirms). Delegate invitation, owner OTP consent, scopes (view only, edit profile, respond to interests), messages by a delegate are labelled,
  delegates can never change credentials, export data or delete the account, owner revokes any time with immediate effect, consent events logged,
  an optional "Family-assisted" label controlled by the owner.
- FRONTEND: Verification page (status, steps, upload, results), Family access page (invite, scopes, revoke), delegate view with clear "acting for" banner.
- TESTS: each level, retention deletion, document privacy (only the verification admin), delegate scopes, revocation, unpublished until consent, labelling.
```

**Your check:** invite a second test account as a family member, give it view-only access and confirm it cannot change settings.

---

## STEP 9: Notification channels, privacy settings and account lifecycle

```text
Follow AGENTS.md. STEP 9: email and SMS channels, privacy controls and account lifecycle.
Read: docs/PRD.md Sections 11.3, 12 (12.4 to 12.11), 17.7, 18; docs/ORIGINAL_BRIEF.md sections 14 and 22.

Build:
- CHANNELS: Nodemailer email through a local development mailbox; an SMS provider interface with a development mock (no vendor hard-coded);
  a WhatsApp interface stub only. Notification delivery logs, preferences per event and channel, quiet hours, frequency caps, digests (daily or weekly),
  unsubscribe, templates in one place. No sensitive details in message previews. Mention DLT and WhatsApp template requirements in docs/PROGRESS.md as real-world to-dos.
- PRIVACY PAGE: profile visibility, hide my profile from specific people (by Matrimony ID, city, employer), photo-access requests, who can send me interests,
  first-message control, pause new interests, online status and last-seen toggles, blocked users list.
- ACCOUNT SETTINGS: change password, optional TOTP two-factor, devices and sessions, new-device alerts, safe account recovery (verified email and a 72-hour cooling-off),
  mobile number change with re-verification.
- LIFECYCLE: pause profile, deactivate, delete account with a grace period and a purge job that follows the retention policy, data export, consent withdrawal,
  inactivity hiding after a configurable period, "I found my match" flow (hides the profile, closes pending requests neutrally, optional success story with separate consent).
- FRONTEND: Notification Preferences, Privacy Settings, Account Settings, Blocked Users, Help and Support pages. Responsive.
- TESTS: delivery logging, preferences respected, hide-from rules in search and recommendations, deletion and purge, export contents, consent withdrawal, recovery cooling-off.
```

**Your check:** change a privacy setting, then confirm a second account can no longer find you.

---

## STEP 10: Membership plans and payments

```text
Follow AGENTS.md. STEP 10: membership plans, entitlements and Razorpay payments.
Read: docs/PRD.md Section 27; docs/ORIGINAL_BRIEF.md sections 17 and 18; AGENTS.md decisions D4, D7, D12.

Build:
- PLANS: membership_plans and entitlements managed by the Payment Admin and Super Admin (Free, Silver, Gold, Platinum as editable rows, not code).
  Replace every hard-coded limit from earlier steps with the entitlement service (daily interests, pending requests, profile views, advanced filters,
  featured placement, priority support). Basic chat and all safety features stay free (D4). No dark patterns: clear cancellation, no hidden auto-renew.
- PAYMENTS: create order, verify the payment signature on the SERVER, success and failure handling, a trusted webhook with signature check and an
  idempotency table (duplicate webhooks must not double-activate), payment history, invoices (PDF), refunds (admin), subscription activation, renewal,
  expiry job and reminders. Handle "paid but the browser closed" by trusting the webhook.
- DEVELOPMENT MODE: a clearly labelled mock gateway when no Razorpay test keys exist, refused in production. Use only environment variables for keys.
- FRONTEND: Membership Plans page (plans from the database), checkout, payment result pages, Payment History, current plan and usage meter.
  Admin pages: plans, subscriptions, payments, refunds, revenue summary.
- TESTS: signature check, duplicate webhook, failed payment, payment success but no frontend callback, expiry, refund, entitlement limits actually enforced.
```

**Your check:** buy a plan in test mode, confirm the limits change, then replay the same webhook and confirm nothing is charged or activated twice.

---

## STEP 11: Public website, trust wording and polish

```text
Follow AGENTS.md. STEP 11: the public website and overall polish.
Read: docs/PRD.md Sections 1.3, 18.1, 26; docs/ORIGINAL_BRIEF.md section 24; the CMS tables from Step 7.

Build:
- PUBLIC PAGES (responsive, brand colours, content from the CMS where it makes sense): About Us, How It Works, Membership Plans (from the database),
  Success Stories (only consented ones), Contact Us (creates a support ticket), FAQ, Privacy Policy, Terms and Conditions, Safety Center, Grievance Officer.
  Mark the legal pages as drafts that need lawyer review in docs/PROGRESS.md.
- TRUST WORDING: reword the landing page badges to claims we can prove today, for example "Contact-verified profiles", "Built with DPDP Act privacy principles",
  "Report and block tools built in". Remove any "100%", "fake-free" or "compliant" claim unless a real process and a legal review exist. Keep the hero design unchanged.
- NAVIGATION: public header and footer, a mobile menu, a bottom navigation for the signed-in app on mobile, consistent layouts across all user pages.
- QUALITY: loading, empty and error states on every page, form focus and keyboard use, WCAG 2.2 AA colour contrast, prefers-reduced-motion, image optimisation,
  code splitting, SEO tags (marketing pages indexable, profile pages noindex), i18n scaffolding with English now and Hindi and Bengali ready.
- TESTS: end-to-end tests (Playwright) for the main journey: register, verify, fill details, search, send interest, accept, chat, report. Screenshots at 375, 768, 1280 and 1920px.
```

**Your check:** click through every page on your phone-sized browser window and note anything that looks broken. Send me screenshots.

---

## STEP 12: Security review, testing and going live

```text
Follow AGENTS.md. STEP 12: final security review, test suites, backups and deployment.
Read: docs/PRD.md Sections 17, 18, 22, 23, Appendix A; docs/ORIGINAL_BRIEF.md sections 22, 23, 26; docs/SRS.md.

Do:
- SECURITY REVIEW against PRD Section 17 and the brief's security list: security headers and CSP, rate limits on every public endpoint, CORS, cookie flags,
  SQL injection checks, input validation coverage, secrets scan (no keys in code or git), dependency vulnerability scan, upload abuse tests, session and 2FA review.
  For EVERY module run IDOR tests (changing IDs to reach another user's data, chat, photo or document) and fix anything found.
- TESTS: complete unit, integration and end-to-end suites, a load test (k6) for search and chat, and a Postman collection exported to docs/ with all endpoints.
- OPERATIONS: Docker compose for local and production-like runs, environment documentation (.env.example for every service), database backup script (pg_dump) and a tested
  RESTORE drill, logging without personal data, health checks, error monitoring setup, a runbook for incidents including breach notification steps.
- DEPLOYMENT GUIDE in plain language: where to host (suggest two simple options with approximate monthly cost), HTTPS, managed PostgreSQL, private object storage,
  environment variables, how to deploy updates and how to roll back. Do not deploy anything without asking me.
- GO-LIVE CHECKLIST in docs/GO_LIVE.md: legal review of Terms, Privacy Policy and the DPDP notice, grievance officer named and published, SMS DLT registration,
  WhatsApp template approval, marriage-age policy decision applied, moderation staffing, real payment keys, real SMS and email providers, backups scheduled.
- FINAL AUDIT: check every row of Appendix A in docs/PRD.md and the SRS list; report what is done, what is partly done and what is deferred.
```

**Your check:** read `GO_LIVE.md`. It is the list of real-world tasks (legal, SMS registration, hosting) that code alone cannot finish.

---

## Utility prompts

### Resume prompt (use when your quota ran out mid-step)

```text
RESUME. Follow AGENTS.md. Do NOT start over and do NOT redo finished work.
1. Audit first (no code changes): look at git status or recent file changes, docs/PROGRESS.md and the migrations, and tell me in a short checklist what is
   DONE, PARTLY done or NOT done for the step I was on: [WRITE THE STEP NUMBER AND NAME HERE].
2. Update docs/PROGRESS.md with that audit.
3. Give a short plan for ONLY the remaining work and continue. Check that PostgreSQL is running before any database test.
Stop and ask only if blocked.
```

### Debug prompt (use when something breaks)

```text
Follow AGENTS.md. Something is broken. Explain in plain words, then fix it.
What I see: [PASTE THE ERROR TEXT OR DESCRIBE IT]. A screenshot is attached if relevant.
1. Find the real cause (check that PostgreSQL and both servers are running first). Do not guess and do not retry the same failing command more than once.
2. Fix it with the smallest change. Add a test that would have caught it.
3. Tell me in 5 lines: what was wrong, what you changed, and how to confirm it is fixed.
```

### Quick status prompt (cheap, good for a smaller model)

```text
Follow AGENTS.md. Do not change any files. In a short checklist tell me which steps of docs/BUILD_PROMPTS.md are DONE, PARTLY done or NOT started, based on the code,
migrations and docs/PROGRESS.md. Then tell me which step I should paste next.
```

### Save-progress prompt (use before you close Antigravity)

```text
Follow AGENTS.md. Update docs/PROGRESS.md now: what is done, what is in progress, what is next, how to start the project, known problems, and decisions made.
Make a git commit if the project is a git repository. Keep it short.
```
