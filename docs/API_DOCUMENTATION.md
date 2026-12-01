# Bandhanika — Complete API Documentation

**Base URL:** `/api`  
**Standard Envelope:**
- Success: `{ "success": true, "data": { ... } }`
- Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

**Security Rules:**
- Mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) require CSRF token (`matrimony_csrf` cookie + `x-csrf-token` header), except signed external webhooks.
- All protected endpoints validate session cookies (`requireAuth` for applicants, `requireAdminAuth` for `/api/admin/*`) and enforce server-side ownership/IDOR checks.

---

## Health Check (`DONE`)

| Method & Path | Who May Call | Request / Validation | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/health` | Public | None | `200`: `{ status: "ok", service: "bandhanika-api", database: "ok" \| "unavailable", timestamp }` | **DONE** |

---

## 1. Authentication & Sessions (`auth.router.ts` — `DONE`)

| Method & Path | Who May Call | Request Body & Validation (Zod) | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/auth/csrf-token` | Public | None | `200`: `{ success: true, csrfToken }` (sets `matrimony_csrf` cookie) | **DONE** |
| `POST /api/auth/register` | Public (Rate limited: 5/15m) | `{ fullName, email, mobile, password, confirmPassword, gender, dateOfBirth (18+), profileFor, termsAccepted: true, privacyAccepted: true }` | `201`: `{ userId, matrimonyId, message }` \| `400` Validation, `409` Duplicate email/mobile, `429` Rate limit | **DONE** |
| `POST /api/auth/resend-otp` | Public (Rate limited) | `{ userId, channel: "email" \| "sms" }` | `200`: `{ message, devOtp? }` \| `429` Cooldown (60s) / max 3 resends | **DONE** |
| `POST /api/auth/verify-email` | Public (Rate limited) | `{ userId, otp (6 digits) }` | `200`: `{ emailVerified: true, verificationLevel, accountStatus }` \| `400` Invalid/expired OTP | **DONE** |
| `POST /api/auth/verify-mobile` | Public (Rate limited) | `{ userId, otp (6 digits) }` | `200`: `{ mobileVerified: true, verificationLevel, accountStatus }` \| `400` Invalid/expired OTP | **DONE** |
| `POST /api/auth/login` | Public (Rate limited: 10/15m) | `{ identifier (email/mobile), password }` | `200`: `{ user, expiresAt }` (sets HttpOnly session cookie) \| `401` Invalid, `423` Locked after 5 fails | **DONE** |
| `POST /api/auth/login-otp/request` | Public (Rate limited) | `{ mobile }` | `200`: Generic success (anti-enumeration) + `devOtp?` in dev | **DONE** |
| `POST /api/auth/login-otp/verify` | Public (Rate limited) | `{ mobile, otp }` | `200`: `{ user, expiresAt }` (sets cookie) \| `401` Invalid OTP | **DONE** |
| `POST /api/auth/forgot-password` | Public (Rate limited) | `{ identifier }` | `200`: Generic success (anti-enumeration) | **DONE** |
| `POST /api/auth/reset-password` | Public (Rate limited) | `{ identifier, otp, newPassword, confirmNewPassword }` | `200`: `{ message }` (revokes all sessions) \| `400` Invalid OTP/password | **DONE** |
| `GET /api/auth/me` | Authenticated Applicant | Session cookie / Bearer token | `200`: `{ user }` \| `401` Unauthorized | **DONE** |
| `POST /api/auth/logout` | Authenticated Applicant | None | `200`: `{ message }` (revokes current session & clears cookie) | **DONE** |
| `GET /api/auth/sessions` | Authenticated Applicant | None | `200`: `{ sessions: [...] }` \| `401` | **DONE** |
| `DELETE /api/auth/sessions/:sessionId` | Authenticated Owner | `sessionId` (UUID) | `200`: `{ message }` \| `404` Not found / not owned | **DONE** |
| `DELETE /api/auth/sessions` | Authenticated Applicant | None | `200`: `{ message }` (revokes all other sessions) | **DONE** |

---

## 2. Profile & Reference Data (`DONE` — Step 2)

| Method & Path | Who May Call | Request Body & Validation | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/profile` | Owner Only | None | `200`: Complete own profile draft + visibility + completeness \| `401` | **DONE (Step 2)** |
| `PUT /api/profile` & `PUT /api/profile/draft` | Owner Only | Full or partial profile payload (Zod + moderation filter) | `200`: Updated profile + server completeness % \| `400` Field errors (incl. dowry/contact block) | **DONE (Step 2)** |
| `PATCH /api/profile/section/:section` | Owner Only | `section` in `personal\|education-career\|family\|address\|preferences` + step payload | `200`: Updated profile + `completenessPercent` \| `400` Validation/moderation error | **DONE (Step 2)** |
| `GET /api/profile/completeness` | Owner Only | None | `200`: `{ completenessPercent, missingSections: [...], status }` | **DONE (Step 2)** |
| `POST /api/profile/publish` | Owner Only | `{ accuracyConfirmed: true }` | `200`: `{ success: true, status: "ACTIVE" \| "PENDING_APPROVAL", message }` \| `400` Incomplete required fields | **DONE (Step 2)** |
| `GET /api/reference-data` | Authenticated / Public | `?category=...` | `200`: Religions, languages, education, occupations, incomes, residence types | **DONE (Step 2)** |
| `GET /api/locations` | Authenticated / Public | `?country=...&state=...&district=...` | `200`: Dependent location hierarchy list | **DONE (Step 2)** |

---

## 3. Photos & Private Access (`DONE` — Step 3)

| Method & Path | Who May Call | Request Body & Validation | Response & Errors | Step |
|---|---|---|---|---|
| `POST /api/photos` | Owner Only | Multipart `photo` (JPEG/PNG/WebP, <=5MB, >=400x400, max 6) + `rightsConfirmed: true`, `visibility`, `isBlurred` | `201`: `{ id, url, thumbnailUrl, status: "pending_scan", duplicateFlagged }` \| `400` Invalid image/extension/size | **DONE (Step 3)** |
| `GET /api/photos/me` | Owner Only | None | `200`: List of own photos with short-lived signed URLs | **DONE (Step 3)** |
| `GET /api/photos/view/:photoId` | Authorized Viewer | Query `?exp=...&thumb=0\|1&sig=...` | `200`: Binary WebP stream (`Cache-Control: private`) \| `403` Expired/Private/Unapproved | **DONE (Step 3)** |
| `PATCH /api/photos/:id` | Owner Only | `{ visibility?, isBlurred?, isMain? }` | `200`: Updated photo metadata \| `403`/`404` | **DONE (Step 3)** |
| `PUT /api/photos/reorder` | Owner Only | `{ photoIds: [uuid, ...] }` | `200`: Reordered photo list \| `403` | **DONE (Step 3)** |
| `DELETE /api/photos/:id` | Owner Only | `id` (UUID) | `200`: `{ deleted: true }` (removes DB row + private storage files) \| `403` | **DONE (Step 3)** |
| `POST /api/photo-access/:profileId` | Authenticated Applicant | None | `201`: `{ id, status: "PENDING" }` \| `400`/`404` | **DONE (Step 3)** |
| `GET /api/photo-access/received` | Owner | None | `200`: Incoming photo-access requests | **DONE (Step 3)** |
| `PATCH /api/photo-access/:id/:decision` | Owner | `decision` in `approve\|deny\|revoke` | `200`: `{ status }` \| `403` | **DONE (Step 3)** |

---

## 4. Search, Matching, Shortlist & Views (`DONE` — Step 4)

| Method & Path | Who May Call | Request / Query & Validation | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/search/profiles` | Active Applicant (Anti-scraping rate limited) | Filters (`ageMin`, `ageMax`, `heightMinCm`, `religion`, `motherTongue`, `city`, `verifiedOnly`, `withPhoto`, etc.), `sort`, `page`, `limit` | `200`: `{ items: [safe search cards], total, page, limit }` \| `400` Max depth (>200), `429` Rate limit | **DONE (Step 4)** |
| `GET /api/search/by-id/:matrimonyId` | Active Applicant (Rate limited) | `matrimonyId` | `200`: Safe profile summary if visible \| `404` Hidden/blocked/not found | **DONE (Step 4)** |
| `GET /api/profiles/:matrimonyId` | Active Applicant (Rate limited) | `matrimonyId` | `200`: Full permitted profile respecting owner visibility (never exposes email/mobile/PIN) \| `403`/`404` | **DONE (Step 4)** |
| `GET /api/matches/recommended` & `/mutual` | Active Applicant | None | `200`: Reciprocal-checked matches with similarity % & matched criteria (never B's prefs) | **DONE (Step 4)** |
| `GET /api/matches/daily` & `/lists` | Active Applicant | `?type=latest\|recently_joined\|verified\|recently_active` | `200`: Daily 10–20 curated recommendations or discovery list | **DONE (Step 4)** |
| `POST /api/feedback/not-interested` | Active Applicant | `{ targetUserId, reason? }` | `201`: `{ saved: true }` | **DONE (Step 4)** |
| `GET / POST / DELETE /api/searches` | Active Applicant | `{ name, filters }` | `200`/`201`: Manage saved searches | **DONE (Step 4)** |
| `POST / DELETE / GET /api/shortlists` | Active Applicant | `{ profileId?, privateNote? }` | `200`/`201`: Add (no duplicates)/remove/list shortlists | **DONE (Step 4)** |
| `GET /api/profile-views` | Active Applicant | `?type=visited\|viewers` | `200`: `{ reciprocalHidden, count, items }` (reciprocal rule enforced) | **DONE (Step 4)** |

---

## 5. Interests, Connections, Contact Sharing & In-App Notifications (`Step 5`)

| Method & Path | Who May Call | Request Body & Validation | Response & Errors | Step |
|---|---|---|---|---|
| `POST /api/interests` | Active Applicant (Eligible age) | `{ recipientId, note? (<=200 chars, moderated) }` | `201`: `{ type: "pending"\|"connected", interest, connection }` \| `400` Inactive/Note, `403` Blocked/Age, `409` Duplicate, `429` Limit/Cooldown | **DONE (Step 5)** |
| `GET /api/interests/sent` & `/received` | Authenticated Applicant | `?status=PENDING\|ACCEPTED\|DECLINED\|WITHDRAWN\|EXPIRED` | `200`: List with safe `SearchCard` profile | **DONE (Step 5)** |
| `GET /api/interests/limits` | Authenticated Applicant | None | `200`: `{ planCode, dailyUsed, dailyLimit, pendingUsed, pendingLimit }` | **DONE (Step 5)** |
| `PATCH /api/interests/:id/accept` | Recipient | None | `200`: `{ interest, connection }` (transactional) | **DONE (Step 5)** |
| `PATCH /api/interests/:id/reject` | Recipient | `{ quiet?: boolean }` | `200`: `{ ...interest, status: "DECLINED" }` | **DONE (Step 5)** |
| `PATCH /api/interests/:id/withdraw` | Sender | None | `200`: `{ ...interest, status: "WITHDRAWN" }` | **DONE (Step 5)** |
| `GET /api/connections` & `DELETE /api/connections/:id` | Connected Participant | `id` (UUID) | `200`: Active connections (phone/email hidden unless approved) or end connection | **DONE (Step 5)** |
| `PATCH /api/connections/:id/first-message-rule` | Connected Participant | `{ firstMessageRule: "either"\|"initiator_only"\|"recipient_only" }` | `200`: Updated connection | **DONE (Step 5)** |
| `POST /api/connections/:id/contact-requests` | Connected Participant | `{ fieldType: "phone" \| "email", expiresInDays? }` | `201`: `{ request, safeMeetingTips }` | **DONE (Step 5)** |
| `PATCH /api/contact-requests/:id/:decision` | Target Owner | `decision` in `approve\|decline\|revoke` | `200`: Updated request + audit log | **DONE (Step 5)** |
| `GET / PATCH / DELETE /api/notifications` | Authenticated Applicant | `PATCH /:id/read`, `PATCH /read-all`, `DELETE /:id` | `200`: `{ items, unreadCount }` (no PII in text) | **DONE (Step 5)** |
| `GET / PUT /api/notifications/preferences` | Authenticated Applicant | Per-event boolean toggles | `200`: Notification preferences | **DONE (Step 5)** |

---

## 6. Real-Time Chat, Blocks & Reports (`DONE` — Step 6)

| Method & Path / Socket Event | Who May Call | Payload & Validation | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/conversations` | Authenticated Applicant | None | `200`: Conversation list with unread counts & safety flags | **DONE (Step 6)** |
| `GET /api/conversations/:id/messages` | Conversation Member | `?cursor=...&limit=30` | `200`: Paginated messages (no access if not member -> `403`) | **DONE (Step 6)** |
| `POST /api/conversations/:id/messages` | Active Member (Passed 6 checks) | `{ body (text, <=2000 chars) }` | `201`: `{ message, maskedWarning?, scamWarning? }` \| `403` Blocked/Ended/First-msg rule, `429` Unreplied cap | **DONE (Step 6)** |
| `PATCH /api/conversations/:id/read` | Conversation Member | `{ lastReadMessageId }` | `200`: `{ readAt }` | **DONE (Step 6)** |
| Socket: `join_conversation`, `send_message`, `mark_read` | Cookie-Auth Member | `{ conversationId, body }` | Emits `new_message`, `message_delivered`, `message_read`, `connection_blocked` | **DONE (Step 6)** |
| `POST / DELETE / GET /api/blocks/:userId` | Authenticated Applicant | `userId` | `200`/`201`: Block/unblock/list | **DONE (Step 6)** |
| `POST /api/reports` & `/api/conversations/:id/report` | Authenticated Applicant | `{ reportedUserId, category, description?, evidenceMessageIds? }` | `201`: `{ reportId, status: "Received" }` | **DONE (Step 6)** |
| `GET /api/reports/me` & `POST /api/reports/:id/appeal` | Reporter / Appealing User | `{ appealReason }` | `200`: Honest status list / 1x appeal | **DONE (Step 6)** |

---

## 7. Admin Panel & Moderation (`/api/admin/*` & `/api/support/*` — `DONE` — Step 7)

| Method & Path | Required Role(s) | Request / Action | Response & Errors | Step |
|---|---|---|---|---|
| `POST /api/admin/auth/login` | Admin Staff | `{ email, password, totpCode? }` | `200`: Admin session cookie \| `401`/`423` Lockout | **DONE (Step 7)** |
| `POST /api/admin/auth/logout` | Authenticated Admin | None | `200`: Clears admin session cookie & revokes token | **DONE (Step 7)** |
| `GET /api/admin/auth/me` | Authenticated Admin | None | `200`: Current admin user profile & permissions | **DONE (Step 7)** |
| `GET /api/admin/dashboard` | Any Admin | None | `200`: Platform metrics & pending queues counts | **DONE (Step 7)** |
| `GET /api/admin/moderation/profiles` | Verification Admin, Super Admin | `?page=1&limit=20` | `200`: Pending profiles review queue | **DONE (Step 7)** |
| `POST /api/admin/moderation/profiles/:userId/approve` | Verification Admin, Super Admin | None | `200`: Activates profile + audit log | **DONE (Step 7)** |
| `POST /api/admin/moderation/profiles/:userId/reject` | Verification Admin, Super Admin | `{ reason }` (mandatory) | `200`: Rejects profile + audit log | **DONE (Step 7)** |
| `POST /api/admin/moderation/profiles/:userId/request-corrections` | Verification Admin, Super Admin | `{ feedback }` | `200`: Requests changes from applicant | **DONE (Step 7)** |
| `GET /api/admin/moderation/photos` | Verification Admin, Moderator, Super Admin | `?page=1&limit=30` | `200`: Unapproved photos queue with signed URLs | **DONE (Step 7)** |
| `POST /api/admin/moderation/photos/:photoId/review` | Verification Admin, Moderator, Super Admin | `{ action: "approve"\|"reject", reason? }` | `200`: Updates photo status + audit log | **DONE (Step 7)** |
| `GET /api/admin/moderation/users` | Content Moderator, Super Admin | `?query=...&status=...` | `200`: Search users with risk scores | **DONE (Step 7)** |
| `POST /api/admin/moderation/users/:userId/hide` | Content Moderator, Super Admin | `{ reason }` | `200`: Hides profile from discovery + audit log | **DONE (Step 7)** |
| `POST /api/admin/moderation/users/:userId/suspend` | Content Moderator, Super Admin | `{ days, reason }` | `200`: Suspends user + terminates sessions | **DONE (Step 7)** |
| `POST /api/admin/moderation/users/:userId/restore` | Content Moderator, Super Admin | `{ reason }` | `200`: Restores suspended/hidden account | **DONE (Step 7)** |
| `POST /api/admin/moderation/users/:userId/ban` | Content Moderator, Super Admin | `{ secondaryAdminId, reason }` (2 reviewers) | `200`: Permanent account ban (§10.3) + audit log | **DONE (Step 7)** |
| `GET /api/admin/reports` | Content Moderator, Super Admin | `?status=...&page=1&limit=25` | `200`: Reports queue | **DONE (Step 7)** |
| `GET /api/admin/reports/:reportId` | Content Moderator, Super Admin | None | `200`: Report detail with snapshot evidence only | **DONE (Step 7)** |
| `POST /api/admin/reports/:reportId/status` | Content Moderator, Super Admin | `{ status, adminNotes? }` | `200`: Updates honest report status to reporter | **DONE (Step 7)** |
| `POST /api/admin/reports/run-thresholds` | Content Moderator, Super Admin | None | `200`: Automated risk threshold evaluation (§10.4) | **DONE (Step 7)** |
| `GET /api/admin/support/tickets` | Support Admin, Super Admin | `?status=...&page=1&limit=20` | `200`: Support tickets list | **DONE (Step 7)** |
| `GET /api/admin/support/tickets/:ticketId` | Support Admin, Super Admin | None | `200`: Ticket thread and user history | **DONE (Step 7)** |
| `POST /api/admin/support/tickets/:ticketId/reply` | Support Admin, Super Admin | `{ body, isInternalNote? }` | `201`: Adds reply to support ticket thread | **DONE (Step 7)** |
| `POST /api/admin/support/tickets/:ticketId/status` | Support Admin, Super Admin | `{ status }` | `200`: Updates ticket status | **DONE (Step 7)** |
| `GET /api/support/grievance-officer` | Public | None | `200`: Statutory Grievance Officer details (§10.5, §18.1) | **DONE (Step 7)** |
| `POST /api/support/tickets` | Public / Applicant | `{ guestEmail?, guestName?, category, subject, description }` | `201`: Submits ticket from Help page | **DONE (Step 7)** |
| `GET /api/admin/cms` | Super Admin, Support Admin | None | `200`: CMS content list | **DONE (Step 7)** |
| `POST /api/admin/cms` | Super Admin | `{ slug, contentType, title, body, metadata, isPublished }` | `200`: Upserts CMS content (D11 consent check) | **DONE (Step 7)** |
| `DELETE /api/admin/cms/:slug` | Super Admin | None | `200`: Deletes CMS item | **DONE (Step 7)** |
| `GET /api/admin/settings` | Super Admin | None | `200`: Dynamic settings (D10 weights, approval flags) | **DONE (Step 7)** |
| `PUT /api/admin/settings/:key` | Super Admin | `{ value }` | `200`: Updates system setting + audit log | **DONE (Step 7)** |
| `GET /api/admin/audit-logs` | Super Admin | `?page=1&limit=30` | `200`: Append-only audit trail viewer | **DONE (Step 7)** |
| `GET /api/admin/chat-inspection` | Super Admin, Content Moderator | `?evidenceId=...` | `200` with evidence ID \| `403` Without evidence (D3) | **DONE (Step 7)** |
| `GET /api/admin/verification-documents` | Profile Verification Admin Only | None | `200` for Verification Admin \| `403` for others (D3) | **DONE (Step 7)** |

---

## 8. Verification & Family Delegates (`DONE` — Step 8)

All verification and delegate permissions are checked by the server. Level 2 selfies are stored privately and exposed only to the Profile Verification Admin through a short-lived, admin-bound signed URL. Level 3 accepts document type and explicit consent only: no government-ID image or number is uploaded or stored. The development review queue records the admin's result; no licensed vendor is connected.

| Method & Path | Who May Call | Request Body & Validation | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/verification/status` | Authenticated owner | None | `200`: Current earned level, exact badges, contact flags, request history, and configured re-verification period | **DONE** |
| `POST /api/verification/photo/start` | Authenticated owner with verified email and mobile | Multipart `selfie` image (JPEG/PNG/WebP; configured size/dimension checks) and `consent=true` | `201`: Pending level-2 review request and versioned consent record; `400` invalid image or missing consent; `409` another pending request | **DONE** |
| `POST /api/verification/id/start` | Authenticated owner with verified email and mobile | Strict `{ documentType, consent: true }`; unknown fields are rejected | `201`: Pending level-3 review request and versioned consent record; no image/number is accepted or stored | **DONE** |
| `POST /api/verification/requests/:requestId/appeal` | Request owner | `{ message }` (10–1000 chars); one appeal per rejected request | `200`: Appeal queued; `404` request is not owned; `400` ineligible appeal | **DONE** |
| `POST /api/verification/mobile-change/start` | Authenticated owner | `{ mobile }`; rate limited | `200`: Sends OTP to the new mobile; `409` number already registered | **DONE** |
| `POST /api/verification/mobile-change/confirm` | Authenticated owner | `{ otp }` (6 digits); rate limited | `200`: Confirms mobile and expires higher verification levels | **DONE** |
| `GET /api/admin/verification/requests` | Profile Verification Admin only | None | `200`: Pending and appealed verification queue; all other roles, including Super Admin, receive `403` | **DONE** |
| `GET /api/admin/verification/requests/:requestId` | Profile Verification Admin only | Request ID | `200`: Review metadata and an expiring selfie URL (level 2); `403` for all other roles | **DONE** |
| `GET /api/admin/verification/requests/:requestId/selfie` | Profile Verification Admin only | Signed `expiresAt` and `signature` query values | `200`: Private WebP; expired/invalid links are rejected | **DONE** |
| `POST /api/admin/verification/requests/:requestId/decision` | Profile Verification Admin only | `{ decision: "APPROVED"\|"REJECTED", matchResult: "matched"\|"not_matched", reason? }` | `200`: Records result, audit event, and configurable expiry/retention; approvals require a match | **DONE** |
| `GET /api/delegates` | Authenticated owner | None | `200`: Owner's invitations and active/revoked grants | **DONE** |
| `GET /api/delegates/settings` | Authenticated owner | None | `200`: Owner-controlled family-assisted label and profile-consent status | **DONE** |
| `POST /api/delegates/invite` | Owner with verified mobile | `{ email \| mobile, relationship, scopes[] }`; invitee must already have an account; sends OTP to owner | `201`: Pending owner-consent grant; development OTP appears only in development | **DONE** |
| `POST /api/delegates/:delegateId/consent-code` | Owner with verified mobile | Pending invitation ID | `200`: Resends owner-consent OTP | **DONE** |
| `POST /api/delegates/:delegateId/consent` | Inviting owner | `{ otp }` (6 digits) | `200`: Activates grant and records consent event | **DONE** |
| `PATCH /api/delegates/:delegateId/scopes` | Owner | `{ scopes[] }` (non-empty subset of `view_only`, `edit_profile`, `respond_to_interests`) | `200`: Replaces grant scopes and records event | **DONE** |
| `DELETE /api/delegates/:delegateId` | Owner | Grant ID | `200`: Immediately revokes active or pending grant | **DONE** |
| `GET /api/delegates/acting` | Authenticated delegate | None | `200`: Active, unexpired grants and candidate names | **DONE** |
| `GET /api/delegates/acting/:ownerUserId/profile` | Delegate with `view_only` or `edit_profile` scope | Owner user ID | `200`: Scoped profile view; unauthorized scope or revoked grant is denied | **DONE** |
| `PUT /api/delegates/acting/:ownerUserId/profile` | Delegate with `edit_profile` scope | Non-empty subset of `{ aboutYourself, maritalStatus, heightCm, religion, motherTongue, city, state }`; validated with existing profile rules | `200`: Saves permitted fields only; credentials, photos, publication, export, and deletion are unavailable to delegates | **DONE** |
| `GET /api/delegates/acting/:ownerUserId/interests` | Delegate with `respond_to_interests` scope | Owner user ID | `200`: Pending incoming interests only | **DONE** |
| `POST /api/delegates/acting/:ownerUserId/interests/:interestId/respond` | Delegate with `respond_to_interests` scope | `{ decision: "accept"\|"decline" }` | `200`: Response is attributed to the delegate and relationship | **DONE** |
| `PATCH /api/delegates/family-assisted-label` | Profile owner | `{ enabled: boolean }` | `200`: Updates/removes optional public label and records event | **DONE** |
| `POST /api/delegates/profile-consent/start` and `/confirm` | Adult owner with verified mobile | Confirmation uses `{ otp }` (6 digits) | `200`: Confirms owner consent; family-managed profile cannot publish before confirmation | **DONE** |

---

## 9. Privacy, Channels & Account Lifecycle (`DONE` — Step 9)

| Method & Path | Who May Call | Request / Body | Response & Errors | Step |
|---|---|---|---|---|
| `GET / PUT /api/settings/privacy` | Owner | Profile visibility (`everyone`/`connections`/`hidden`), `whoCanSendInterests`, `firstMessageControl`, `pauseInterests`, `showOnlineStatus`, `showLastSeen` | `200`: Privacy settings object | **DONE (Step 9)** |
| `GET / POST / DELETE /api/settings/privacy/hidden-from` | Owner | `{ ruleType: "matrimony_id"\|"city"\|"employer", matchValue }` | `200`/`201`: Silent mutual hide rules | **DONE (Step 9)** |
| `GET / POST / DELETE /api/blocks` & `/api/blocks/:userId` | Owner | `userId` | `200`: List blocked users / block user / unblock | **DONE (Step 9)** |
| `GET /api/notifications/unsubscribe` | Public (1-Click) | `?token=...` | `200`: Unsubscribes email channel via safe token | **DONE (Step 9)** |
| `GET / PUT /api/settings/notifications` | Owner | Event toggles, channel flags (email/sms/whatsapp), quiet hours (`start`/`end`), digest frequency | `200`: Updated notification channel preferences | **DONE (Step 9)** |
| `GET /api/settings/notifications/logs` | Owner | `?page=1&limit=20` | `200`: Masked notification delivery audit logs | **DONE (Step 9)** |
| `POST /api/account/change-password` | Owner | `{ currentPassword, newPassword }` | `200`: Updates Argon2id hash & revokes all other sessions | **DONE (Step 9)** |
| `POST /api/account/2fa/setup` | Owner | None | `200`: `{ secret, otpauthUrl }` (RFC 6238 TOTP) | **DONE (Step 9)** |
| `POST /api/account/2fa/enable` | Owner | `{ secret, code }` | `200`: Verifies code and enables 2FA | **DONE (Step 9)** |
| `POST /api/account/2fa/disable` | Owner | `{ currentPassword }` | `200`: Verifies password and disables 2FA | **DONE (Step 9)** |
| `POST /api/account/recovery/request` | Public / Owner | `{ email }` | `200`: Starts recovery with 72h cooling-off | **DONE (Step 9)** |
| `POST /api/account/recovery/complete` | Public | `{ recoveryId, token, newPassword }` | `200`: Resets password \| `400` if cooling-off active | **DONE (Step 9)** |
| `POST /api/account/pause` & `/reactivate` | Owner | None | `200`: Toggles profile search status between PAUSED and ACTIVE | **DONE (Step 9)** |
| `POST /api/account/deactivate` | Owner | `{ reason? }` | `200`: Deactivates account and terminates sessions | **DONE (Step 9)** |
| `POST /api/account/mark-matched` | Owner | `{ outcome: "engaged"\|"married", successStoryConsent, storyText? }` | `200`: Hides profile from search, neutrally closes pending interests | **DONE (Step 9)** |
| `POST /api/account/deletion-request` | Owner | `{ password, reason? }` | `200`: Starts 30-day grace period deletion | **DONE (Step 9)** |
| `POST /api/account/deletion-cancel` | Owner | None (sign in during 30 days) | `200`: Cancels deletion and restores active profile | **DONE (Step 9)** |
| `GET /api/account/export` | Owner | None | `200`: Complete DPDP Act JSON data archive without credentials | **DONE (Step 9)** |
| `POST /api/account/consent-withdraw` | Owner | `{ consentType }` | `200`: Revokes consent record and logs activity | **DONE (Step 9)** |

---

## 10. Membership Plans & Payments (`Step 10`)

| Method & Path | Who May Call | Request / Body | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/plans` | Public / Applicant | None | `200`: Active plans & limits from `membership_plans` | **Step 10** |
| `POST /api/payments/create-order` | Owner | `{ planId }` | `201`: `{ orderId, amountInr, currency, gatewayMode }` | **Step 10** |
| `POST /api/payments/verify` | Owner | `{ razorpayOrderId, razorpayPaymentId, razorpaySignature }` | `200`: `{ subscriptionStatus, entitlements }` \| `400` Bad signature | **Step 10** |
| `POST /api/payments/webhook` | Signed Razorpay Webhook | Raw body + `x-razorpay-signature` | `200`: Idempotent activation via `payment_webhook_events` | **Step 10** |
| `GET /api/payments/history` & `/invoices/:id` | Owner | `id` | `200`: Payment history / PDF invoice | **Step 10** |
| `GET / POST /api/admin/plans` & `/payments/:id/refund` | Payment Admin, Super Admin | Plan JSON / `{ reason }` | `200`: Updates plans or issues Razorpay refund + audit log | **Step 10** |

---

## 11. Public Site & CMS (`Step 11`)

| Method & Path | Who May Call | Request / Body | Response & Errors | Step |
|---|---|---|---|---|
| `GET /api/public/pages/:slug` | Public | `slug` (`about\|how-it-works\|privacy\|terms\|safety\|grievance`) | `200`: CMS content + Grievance Officer details | **Step 11** |
| `GET /api/public/faqs` & `/success-stories` | Public | None | `200`: Published FAQs & explicitly consented stories | **Step 11** |
| `POST /api/public/contact` | Public (Rate limited) | `{ name, email, subject, message }` | `201`: Creates `support_requests` ticket | **Step 11** |

---

## Google OAuth 2.0 Authentication

- `GET /api/auth/google`: Starts Google OAuth 2.0 PKCE (`S256`) flow, sets `bandhanika_google_oauth` `HttpOnly` state cookie, and redirects to Google.
- `GET /api/auth/google/callback`: Verifies `state` cookie and authorization code with Google, links/signs in existing users (redirecting to `/dashboard`), or sets a signed 15-minute `bandhanika_google_pending` cookie and redirects new users to `/google-signup`.
- `GET /api/auth/google/pending`: Returns `{ email, fullName }` from the verified pending Google sign-up cookie.
- `POST /api/auth/google/complete-signup`: Validates `mobile`, `gender`, `dateOfBirth` (18+), `profileFor`, and DPDP/Terms consents; creates the `User` (`emailVerified: true`), starts an `HttpOnly` session, and returns `201`.
