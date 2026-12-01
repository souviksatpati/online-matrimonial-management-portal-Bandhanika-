# Bandhanika — Core Workflows & Edge Cases

**Sources:** `docs/PRD.md` (§3–§12, §16), `AGENTS.md` (D2–D11), `docs/ORIGINAL_BRIEF.md` (§4–§14, §23)

---

## 1. Core End-to-End Workflows

### 1.1 Registration & Verification
1. User submits registration form (`fullName`, `email`, `mobile`, `password`, `gender`, `dateOfBirth`, `profileFor`, `termsAccepted`, `privacyAccepted`).
2. Server checks rate limits, validates Zod schema, verifies `age >= 18`, hashes password with **Argon2id**, creates `users` row (`accountStatus = pending_verification`, `verificationLevel = 0`) + versioned `user_consents` inside a DB transaction.
3. Server generates 6-digit email & mobile OTPs (Argon2id-hashed in `otp_verifications`), sends via Email/SMS provider (dev console/UI in development).
4. User verifies email & mobile OTPs. Once **both** are verified, `accountStatus` becomes `active`, `verificationLevel` upgrades to `1` (*Contact verified*), and `user_verifications` records the event.
5. **Family-created edge:** If `profileFor != 'self'` (Step 8), profile remains `PENDING_OWNER_CONSENT` until the adult owner verifies their own mobile and confirms consent via OTP.

### 1.2 Profile Publication
1. Applicant completes Steps 1–6 in the `/dashboard` wizard (autosaved via `PUT /api/profile/section/:section`).
2. Server validates all inputs, runs free-text moderation (blocks phone numbers, emails, URLs, social handles, UPI IDs, and dowry words), enforces conditional rules (children required if divorced/widowed/separated), and calculates server-side completeness %.
3. Applicant reviews public preview (Step 7), checks accuracy declaration, and clicks **Publish** (`POST /api/profile/publish`).
4. Server checks minimum completeness & photo rules, then reads the configurable `require_manual_profile_approval` setting:
   - If `true`: sets status to `PENDING_APPROVAL` (queued for Profile Verification Admin).
   - If `false`: sets status to `ACTIVE` and syncs the `search_profiles` read model.

### 1.3 Search & Two-Way Matching
1. Applicant submits search filters (`GET /api/search/profiles`) or views daily recommendations (`GET /api/matches/recommended` / `daily`).
2. Server checks per-account/IP/device rate limits and applies Stage A filters: `status = ACTIVE`, excludes blocked users, excludes `hidden_from_rules` matches, applies viewer's `must-have` filters.
3. For **recommendations & Mutual Matches**, server computes `score(A -> B)` and `score(B -> A)` using configurable weights (D10) and verifies **A satisfies B's must-haves**.
4. Server returns only permitted fields from `search_profiles` with a match % and short explanation—**never revealing B's preferences or undisclosed fields**.

### 1.4 Interest → Connection → Chat → Contact Sharing
1. **Interest:** A clicks *Express Interest* on B (`POST /api/interests`). Server verifies: both `ACTIVE`, no block, no `hidden_from_rules`, marriage-age flag satisfied (men >= 21 if Option B active), no duplicate pending request, no active cooldown (90d after reject/expire, 7d after withdraw), daily/pending entitlement limits not exceeded. Creates `interest_requests` (`PENDING`) + optional moderated 200-char note; notifies B.
2. **Response:** B clicks *Accept* (`PATCH /api/interests/:id/accept`). Inside a DB transaction, server updates interest to `ACCEPTED`, creates canonical `connections` row (`user_a < user_b`, `ACTIVE`), creates `conversations` + 2 `conversation_participants`, and notifies A. **Phone and email remain hidden.**
3. **Chat:** A & B exchange real-time text messages via Socket.IO. Every message passes 6 server checks (auth, active accounts, `ACTIVE` connection, no block, active conversation, first-message permission) + anti-fraud guardrails (masks phone/email/UPI/links in early messages, scam warnings, max 3 unreplied messages).
4. **Contact Sharing:** Either user sends a per-field `contact_share_requests` (`phone` or `email`). Recipient sees safe-meeting tips, approves with optional expiry, and can revoke anytime.

### 1.5 Report Handling & Enforcement
1. User reports a profile or conversation (`POST /api/reports` or `POST /api/conversations/:id/report`), optionally selecting recent chat messages as evidence.
2. Server creates `user_reports` + `report_status_history` (`Received`) and runs automated triage (scam/threat patterns -> expedited queue; >=3 fake reports in 7d -> auto-hide pending review; >=5 distinct blocks in 7d -> throttle).
3. Content Moderator reviews in `/admin` (seeing attached evidence only, never unread chat history), takes action (`hide`, `suspend`, `restore`, `ban` [needs 2 reviewers], or `no_action`), logged to `moderation_actions` + `admin_audit_logs`.
4. Reporter sees honest status updates (`Received` -> `Under review` -> `Action taken` / `No action` / `Closed`). Affected user gets 1 appeal.

### 1.6 Verification (Level 2 & Level 3)
1. Applicant starts Photo (Level 2) or optional ID (Level 3) verification (`POST /api/verification/photo/start` or `/id/start`).
2. In dev mode, selfie/doc is stored in private storage and queued for **Profile Verification Admin**. In prod, routed to licensed liveness/DigiLocker vendor.
3. On decision, `user_verifications` records only `{ level, method, result, vendor_ref, verified_at, expires_at }`. **Aadhaar numbers are never stored**, and verification images are purged after the decision retention window.
4. Badge updates honestly (*Photo verified* / *ID verified*). Re-verification triggers on mobile change or after 24 months.

### 1.7 Membership & Payment (Step 10)
1. Applicant selects a plan (from `membership_plans`) and creates a server-side order (`POST /api/payments/create-order`).
2. User completes Razorpay checkout (or dev mock gateway).
3. Server verifies Razorpay signature (`POST /api/payments/verify`) **and/or** receives signed Razorpay webhook (`POST /api/payments/webhook` checked against `payment_webhook_events` idempotency table).
4. Inside a transaction, server records `payments`, activates `subscriptions`, updates `entitlements`, generates invoice, and notifies user.

### 1.8 Account Deletion & Lifecycle
1. User requests deletion (`POST /api/account/deletion-request`) after re-authentication.
2. Server revokes all active sessions, hides profile from search immediately, ends active conversations cleanly, logs `data_deletion_requests` (`pending_purge` with configurable grace period).
3. Scheduled purge job anonymizes/deletes personal data per retention policy (retaining only legally required audit/payment/safety records), then sends final confirmation.

---

## 2. Key Edge Cases & System Handling
*(Covers edge cases from `PRD.md` §2–§16 and `ORIGINAL_BRIEF.md` requirement areas—note `ORIGINAL_BRIEF.md` §23 describes its relationship to the PRD.)*

| Edge Case | System Behaviour |
|---|---|
| **Simultaneous Interest (Race Condition)** | A and B send interest to each other at the exact same millisecond. DB transaction + unique partial index on unordered active pair `(least(u1,u2), greatest(u1,u2))` prevents duplicate connections; second request sees existing pending/active record and resolves cleanly into **one** connection. |
| **Paid in Razorpay, Browser Closed Before Callback** | Frontend never gets `/verify` callback. Server trusts the signed Razorpay **webhook**, checks `payment_webhook_events` for idempotency, activates subscription, and updates entitlements automatically. |
| **Duplicate Webhook Delivery** | Razorpay retries the same webhook event. `payment_webhook_events` unique constraint on `provider_event_id` returns `200 OK` immediately without double-charging or extending the subscription twice. |
| **User Blocks During Active Chat** | User A blocks User B while B has the chat tab open. Server immediately marks connection `BLOCKED`, emits socket disconnect/disable event, rejects any in-flight `send_message` with `403`, and hides both profiles from each other. |
| **Fake Image Extension / EXIF GPS Leak** | User renames `malware.exe` or `id_card.pdf` to `.jpg`. Server inspects file magic bytes via `sharp`, rejects invalid image content, strips all EXIF/GPS metadata, and re-encodes to WebP before saving to private storage. |
| **Direct URL / IDOR Tampering** | User changes `/api/conversations/:id/messages` or `/api/photos/:id` to another user's UUID. Server verifies session ownership/membership on every request and returns `403 Forbidden` or `404` without leaking data. |
| **Under-21 Male Applicant (Option B)** | Male aged 18–20 registers and completes profile. Can browse search/matches, but server blocks sending or receiving interest requests with clear policy notice until his 21st birthday. |
| **Delegate Tries to Lock Out Owner** | Family delegate attempts to change owner's email, mobile, password, or delete account. Server rejects (`403`)—only the verified adult owner with OTP confirmation can perform credential/account-lifecycle actions. |
| **Mobile Number Changed After Verification** | User changes mobile number. Server requires new OTP verification, resets Level 1/2/3 verification status as configured, and revokes/alerts active sessions against SIM-swap risk. |
| **Lost Mobile Phone Recovery** | User cannot receive SMS OTP. Must use verified email recovery + **72-hour cooling-off period** with alerts sent to both channels before recovery completes. |
| **Account Deactivated / Paused Mid-Interest** | Pending outbound/inbound interests are paused or closed neutrally per policy; active chats show `Closed due to account deactivation` and disable sending. |
