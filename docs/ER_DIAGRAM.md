# Bandhanika — Entity-Relationship Diagram & Table Catalog

**Sources:** `docs/PRD.md` (§14.1–§14.6), `docs/ORIGINAL_BRIEF.md` (§16), `AGENTS.md` (D2, D3, D8, D9), `server/prisma/schema.prisma`

---

## 1. Implementation Status Legend
- **DONE** — Table already exists in `server/prisma/schema.prisma` and PostgreSQL.
- **Step 2..Step 9** — Implemented and migrated; later steps remain planned.

---

## 2. Complete Mermaid ER Diagram

```mermaid
erDiagram
    %% ===== DONE (Phase 1 Auth & Core) =====
    users {
        uuid id PK
        varchar matrimony_id UK
        varchar email UK
        varchar mobile UK
        varchar pending_mobile UK
        varchar account_status
        int verification_level
    }
    account_sessions {
        uuid id PK
        uuid user_id FK
        text session_token_hash
        timestamptz expires_at
    }
    otp_verifications {
        uuid id PK
        uuid user_id FK
        varchar purpose
        text otp_hash
    }
    user_consents {
        uuid id PK
        uuid user_id FK
        varchar consent_type
        varchar version
    }
    account_activity {
        uuid id PK
        uuid user_id FK
        varchar event_type
    }
    user_verifications {
        uuid id PK
        uuid user_id FK
        int level
        varchar method
        varchar result
        timestamptz expires_at
    }

    users ||--o{ account_sessions : "has (DONE)"
    users ||--o{ otp_verifications : "receives (DONE)"
    users ||--o{ user_consents : "accepts (DONE)"
    users ||--o{ account_activity : "logs (DONE)"
    users ||--o{ user_verifications : "earns (DONE)"

    %% ===== STEP 2: Profile Data =====
    profiles {
        uuid id PK
        uuid user_id UK,FK
        varchar status
        int completeness_percent
        boolean family_managed
        boolean family_assisted_label
        varchar owner_consent_status
    }
    personal_details {
        uuid id PK
        uuid user_id UK,FK
        varchar marital_status
        int height_cm
        varchar religion
        varchar mother_tongue
    }
    education_details {
        uuid id PK
        uuid user_id FK
        varchar highest_education
        varchar degree
    }
    career_details {
        uuid id PK
        uuid user_id FK
        varchar occupation
        varchar employment_type
        varchar income_range
    }
    family_details {
        uuid id PK
        uuid user_id UK,FK
        varchar family_type
        int num_brothers
        int num_sisters
    }
    user_addresses {
        uuid id PK
        uuid user_id UK,FK
        varchar country
        varchar state
        varchar district
        varchar city
    }
    partner_preferences {
        uuid id PK
        uuid user_id UK,FK
        int min_age
        int max_age
        boolean verified_only
    }
    preference_values {
        uuid id PK
        uuid preference_id FK
        varchar field_name
        varchar value
        varchar priority
    }
    privacy_settings {
        uuid id PK
        uuid user_id UK,FK
        jsonb field_visibility
        boolean pause_new_interests
        varchar first_message_rule
    }
    profile_horoscope_details {
        uuid id PK
        uuid user_id UK,FK
        text birth_time_enc
        text birth_place_enc
    }
    reference_categories {
        uuid id PK
        varchar code UK
        varchar name
    }
    reference_values {
        uuid id PK
        uuid category_id FK
        varchar value
        varchar parent_value
    }

    users ||--o| profiles : "owns (Step 2)"
    users ||--o| personal_details : "has (Step 2)"
    users ||--o{ education_details : "has (Step 2)"
    users ||--o{ career_details : "has (Step 2)"
    users ||--o| family_details : "has (Step 2)"
    users ||--o| user_addresses : "has (Step 2)"
    users ||--o| partner_preferences : "sets (Step 2)"
    partner_preferences ||--o{ preference_values : "contains (Step 2)"
    users ||--o| privacy_settings : "configures (Step 2)"
    users ||--o| profile_horoscope_details : "stores_enc (Step 2)"
    reference_categories ||--o{ reference_values : "groups (Step 2)"

    %% ===== STEP 3: Photos & Access =====
    profile_photos {
        uuid id PK
        uuid user_id FK
        varchar storage_key
        varchar status
        varchar visibility
        boolean is_main
    }
    photo_hashes {
        uuid id PK
        uuid photo_id UK,FK
        varchar phash
        boolean duplicate_flagged
    }
    photo_access_requests {
        uuid id PK
        uuid requester_id FK
        uuid owner_id FK
        varchar status
    }

    users ||--o{ profile_photos : "uploads (Step 3)"
    profile_photos ||--o| photo_hashes : "hashed_as (Step 3)"
    users ||--o{ photo_access_requests : "requests_or_owns (Step 3)"

    %% ===== STEP 4: Search, Matches, Shortlist, Views =====
    search_profiles {
        uuid user_id PK,FK
        varchar matrimony_id UK
        varchar gender
        int age
        varchar city
        varchar status
        int verification_level
        boolean family_assisted_label
    }
    saved_searches {
        uuid id PK
        uuid user_id FK
        varchar name
        jsonb filters
    }
    shortlisted_profiles {
        uuid id PK
        uuid user_id FK
        uuid shortlisted_user_id FK
        text private_note
    }
    profile_views {
        uuid id PK
        uuid profile_id FK
        uuid viewer_id FK
        timestamptz viewed_at
    }
    match_feedback {
        uuid id PK
        uuid user_id FK
        uuid target_user_id FK
        varchar reason
    }

    users ||--o| search_profiles : "projects_to (Step 4)"
    users ||--o{ saved_searches : "saves (Step 4)"
    users ||--o{ shortlisted_profiles : "shortlists (Step 4)"
    users ||--o{ profile_views : "views_or_viewed (Step 4)"
    users ||--o{ match_feedback : "gives (Step 4)"

    %% ===== STEP 5: Interests, Connections, Contact Sharing, Notifications =====
    interest_requests {
        uuid id PK
        uuid sender_id FK
        uuid recipient_id FK
        varchar pair_key
        varchar status
        varchar note
        uuid response_actor_user_id FK
        varchar response_actor_label
        timestamptz expires_at
        timestamptz cooldown_until
    }
    connections {
        uuid id PK
        uuid user_a FK
        uuid user_b FK
        uuid interest_id FK
        varchar status
        varchar first_message_rule
    }
    connection_history {
        uuid id PK
        uuid connection_id FK
        varchar event_type
        uuid actor_id FK
    }
    contact_share_requests {
        uuid id PK
        uuid connection_id FK
        uuid requester_id FK
        uuid owner_id FK
        varchar field_type
        varchar status
        timestamptz expires_at
    }
    contact_share_logs {
        uuid id PK
        uuid connection_id FK
        uuid actor_id FK
        uuid owner_id FK
        varchar field_type
        varchar event_type
    }
    notifications {
        uuid id PK
        uuid user_id FK
        varchar event_type
        boolean is_read
    }
    notification_preferences {
        uuid id PK
        uuid user_id UK,FK
        boolean interest_received
        boolean interest_accepted
        boolean interest_declined
        boolean interest_expiring
        boolean connection_ended
        boolean contact_share_request
    }
    entitlements {
        uuid id PK
        uuid user_id UK,FK
        varchar plan_code
        int daily_interest_limit
        int pending_interest_limit
    }

    users ||--o{ interest_requests : "sends_receives (Step 5)"
    users ||--o{ interest_requests : "response_actor (Step 8)"
    users ||--o{ connections : "connects_in (Step 5)"
    connections ||--o{ connection_history : "audits (Step 5)"
    connections ||--o{ contact_share_requests : "shares_contact (Step 5)"
    connections ||--o{ contact_share_logs : "logs_share (Step 5)"
    users ||--o{ notifications : "receives (Step 5)"
    users ||--o| notification_preferences : "configures (Step 5)"
    users ||--o| entitlements : "has_limits (Step 5)"

    %% ===== STEP 6: Chat, Blocks & Reports =====
    conversations {
        uuid id PK
        uuid connection_id UK,FK
        varchar status
    }
    conversation_participants {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        boolean is_muted
        timestamptz last_read_at
    }
    messages {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        varchar message_type
        text body
        varchar status
    }
    message_read_receipts {
        uuid id PK
        uuid message_id FK
        uuid user_id FK
        timestamptz read_at
    }
    blocked_users {
        uuid id PK
        uuid blocker_id FK
        uuid blocked_id FK
    }
    user_reports {
        uuid id PK
        uuid reporter_id FK
        uuid reported_user_id FK
        uuid conversation_id FK
        varchar category
        varchar status
    }
    report_status_history {
        uuid id PK
        uuid report_id FK
        varchar status
        text note
    }

    connections ||--o| conversations : "opens (Step 6)"
    conversations ||--o{ conversation_participants : "has_2 (Step 6)"
    conversations ||--o{ messages : "stores (Step 6)"
    messages ||--o{ message_read_receipts : "tracked_by (Step 6)"
    users ||--o{ blocked_users : "blocks (Step 6)"
    users ||--o{ user_reports : "files_or_receives (Step 6)"
    user_reports ||--o{ report_status_history : "tracks (Step 6)"

    %% ===== DONE (Step 7: Admin, Moderation, Risk, Support, CMS) =====
    admin_users {
        uuid id PK
        varchar email UK
        uuid role_id FK
        boolean totp_enabled
    }
    admin_roles {
        uuid id PK
        varchar name UK
    }
    admin_permissions {
        uuid id PK
        uuid role_id FK
        varchar permission_code
    }
    admin_audit_logs {
        uuid id PK
        uuid admin_id FK
        varchar action
        varchar target_type
        uuid target_id
    }
    moderation_flags {
        uuid id PK
        uuid user_id FK
        varchar flag_type
        varchar status
    }
    moderation_actions {
        uuid id PK
        uuid target_user_id FK
        uuid admin_id FK
        varchar action_type
        text reason
    }
    user_risk_scores {
        uuid id PK
        uuid user_id FK
        int score
        jsonb factors
    }
    support_requests {
        uuid id PK
        uuid user_id FK
        uuid assigned_admin_id FK
        varchar status
    }
    cms_contents {
        uuid id PK
        varchar slug UK
        varchar content_type
        boolean is_published
    }
    system_settings {
        varchar key PK
        jsonb value
    }

    admin_roles ||--o{ admin_users : "assigned_to (DONE)"
    admin_roles ||--o{ admin_permissions : "grants (DONE)"
    admin_users ||--o{ admin_audit_logs : "writes (DONE)"
    users ||--o{ moderation_flags : "triggers (DONE)"
    users ||--o{ moderation_actions : "receives (DONE)"
    users ||--o{ user_risk_scores : "scored_in (DONE)"
    users ||--o{ support_requests : "submits (DONE)"

    %% ===== STEP 8: Verification & Family Delegates (DONE) =====
    verification_requests {
        uuid id PK
        uuid user_id FK
        int level
        varchar status
        varchar document_type
        varchar match_result
        varchar storage_key
        timestamptz file_expires_at
        timestamptz expires_at
    }
    profile_delegates {
        uuid id PK
        uuid owner_user_id FK
        uuid delegate_user_id FK
        jsonb scopes
        varchar status
        timestamptz expires_at
        timestamptz consented_at
        timestamptz revoked_at
    }
    delegate_consent_events {
        uuid id PK
        uuid owner_user_id FK
        uuid delegate_id FK
        uuid actor_user_id FK
        varchar event_type
        jsonb scopes
    }

    users ||--o{ verification_requests : "requests_verification (DONE)"
    users ||--o{ profile_delegates : "owns_or_is_delegate (DONE)"
    profile_delegates ||--o{ delegate_consent_events : "records_consent_changes (DONE)"
    users ||--o{ delegate_consent_events : "acts_in_consent_events (DONE)"

    %% ===== DONE (Step 9: Privacy Rules, Deletion, Outcomes, Delivery Logs) =====
    hidden_from_rules {
        uuid id PK
        uuid user_id FK
        varchar rule_type
        varchar match_value
    }
    data_deletion_requests {
        uuid id PK
        uuid user_id FK
        varchar status
        timestamptz scheduled_purge_at
    }
    profile_outcomes {
        uuid id PK
        uuid user_id UK,FK
        varchar outcome_type
        boolean story_consent
    }
    consent_records {
        uuid id PK
        uuid user_id FK
        varchar purpose
        varchar version
        boolean granted
    }
    notification_delivery_logs {
        uuid id PK
        uuid notification_id FK
        varchar channel
        varchar status
    }

    users ||--o{ hidden_from_rules : "defines (Step 9)"
    users ||--o{ data_deletion_requests : "requests (Step 9)"
    users ||--o| profile_outcomes : "records (Step 9)"
    users ||--o{ consent_records : "logs (Step 9)"
    notifications ||--o{ notification_delivery_logs : "delivers (Step 9)"

    %% ===== STEP 10: Membership Plans & Payments =====
    membership_plans {
        uuid id PK
        varchar code UK
        varchar name
        int price_inr
        jsonb limits_json
    }
    subscriptions {
        uuid id PK
        uuid user_id FK
        uuid plan_id FK
        varchar status
        timestamptz ends_at
    }
    payments {
        uuid id PK
        uuid user_id FK
        uuid plan_id FK
        varchar razorpay_order_id UK
        varchar status
    }
    payment_webhook_events {
        uuid id PK
        varchar provider_event_id UK
        varchar event_type
        boolean processed
    }

    membership_plans ||--o{ entitlements : "configures (Step 10)"
    membership_plans ||--o{ subscriptions : "subscribed_as (Step 10)"
    users ||--o{ subscriptions : "holds (Step 10)"
    users ||--o{ payments : "pays (Step 10)"
```

---

## 3. Plain-Language Table Descriptions

### Already Built (`DONE` — 6 Tables)
1. **`users`**: Stores login identity (`matrimony_id`, email, mobile, Argon2id password hash), age/gender eligibility, verification level, and account status.
2. **`account_sessions`**: Tracks active and revoked login sessions per device using hashed session tokens.
3. **`otp_verifications`**: Stores hashed 6-digit OTPs, expiry times, and attempt counters for email/mobile verification, OTP login, and password resets.
4. **`user_consents`**: Records versioned legal acceptance (Terms, Privacy Notice) with timestamps and withdrawal tracking.
5. **`account_activity`**: Logs important security events (login, lockout, password reset, session revocation) for the user's security history.
6. **`user_verifications`**: Stores earned verification milestones (Level 1 Contact, Level 2 Photo, Level 3 ID) without ever storing Aadhaar numbers or ID images.

### Step 2: Profile Data (`DONE` — 12 Tables)
7. **`profiles`**: Holds the profile lifecycle status (`DRAFT`, `PENDING_APPROVAL`, `ACTIVE`, `PAUSED`, etc.), completeness %, and family-assisted flag.
8. **`personal_details`**: Stores height, weight, marital status, religion, caste/gotra, diet, habits, bio, children (if applicable), and relocation/citizenship fields.
9. **`education_details`**: Holds one or more educational qualifications per applicant.
10. **`career_details`**: Holds occupation, employment type, company (with "industry only" option), and self-declared income range.
11. **`family_details`**: Stores parent occupations, family type/values/status, sibling counts, and native place (no family contact numbers).
12. **`user_addresses`**: Stores Country, State, District, City, Locality, PIN code, and residence type (full address/PIN kept private).
13. **`partner_preferences`**: Stores desired partner age/height/income ranges, verification/photo filters, and gotra exclusion flags.
14. **`preference_values`**: Child table storing multi-select preference items (religions, languages, locations, diets) with `must_have` / `preferred` / `no_preference` priority.
15. **`privacy_settings`**: Stores per-field visibility rules (`everyone`, `connections_only`, `only_me`), interest pause toggle, and first-message rules.
16. **`profile_horoscope_details`**: Stores optional birth time and birth place encrypted at column level, private by default.
17. **`reference_categories`**: Lookup categories (religions, languages, education levels, occupations, locations).
18. **`reference_values`**: Configurable dropdown options belonging to each reference category.

### Step 3: Photos & Storage (`DONE` — 4 Tables)
19. **`profile_photos`**: Stores private storage keys, dimensions, display order, visibility, blur flag, and scan/approval status (never raw image bytes).
20. **`photo_hashes`**: Stores perceptual hashes (`pHash`) to flag duplicate/stolen photos across accounts.
21. **`photo_access_requests`**: Tracks requests to view an applicant's private photo gallery, approvals, denials, and revocations.

### Step 4: Search, Matches, Shortlist & Views (`DONE` — 5 Tables + System Settings & Blocks/Hidden Rules)
22. **`search_profiles`**: Dedicated read-only search projection containing *only* safe public fields so private details can never leak in search results.
23. **`saved_searches`**: Stores an applicant's named search filter combinations for quick reuse.
24. **`shortlisted_profiles`**: Stores profiles saved by an applicant along with a private note visible only to the author.
25. **`profile_views`**: Logs profile visits (retained for 90 days) to power "Recently Viewed" and reciprocal "Who Viewed Me".
26. **`match_feedback`**: Stores private "Not interested" feedback reasons to improve that user's own recommendations.

### Step 5: Interests, Connections, Contact Sharing & Notifications (7 Tables)
27. **`interest_requests`**: Tracks sent/received interests, 200-char notes, status (`PENDING`, `ACCEPTED`, `DECLINED`, `WITHDRAWN`, `EXPIRED`), 30-day expiry, and cooldowns.
28. **`connections`**: Stores approved connections using canonical `(user_a < user_b)` ordering so simultaneous requests cannot create duplicates.
29. **`connection_history`**: Audits connection creation, ending, and blocking events.
30. **`contact_share_requests`**: Tracks per-field (`phone`, `email`) sharing requests, consent approvals, optional expiry, and revocations.
31. **`notifications`**: Stores in-app notifications and unread status.
32. **`notification_preferences`**: Stores per-channel and per-event notification toggles, quiet hours, and digest settings.
33. **`entitlements`**: Holds each user's active limits (daily interests, pending cap, view limits, advanced filters) driven by config or plan.

### Step 6: Real-Time Chat, Blocks & Reports (7 Tables)
34. **`conversations`**: Represents a 1-to-1 chat room linked to one connection.
35. **`conversation_participants`**: Tracks the 2 members of a conversation, mute state, and last-read timestamp.
36. **`messages`**: Stores text/system messages (keeping `message_type` extensible for future images), delivery status, and delegate labels.
37. **`message_read_receipts`**: Records when each participant read messages.
38. **`blocked_users`**: Stores private user-to-user blocks that immediately disable search visibility, interests, and chat.
39. **`user_reports`**: Stores abuse/fake-profile reports and any chat evidence explicitly attached by the reporter.
40. **`report_status_history`**: Tracks honest report progress (`Received`, `Under review`, `Action taken`, `No action`, `Closed`).

### Step 7: Admin Panel, Moderation & CMS (`DONE` — 10 Tables)
41. **`admin_users`**: Separate staff login accounts for `/admin` with mandatory 2FA.
42. **`admin_roles`**: Defines the 5 admin roles (Super Admin, Profile Verification Admin, Customer Support Admin, Payment Admin, Content Moderator).
43. **`admin_permissions`**: Maps granular server permissions to each admin role.
44. **`admin_audit_logs`**: Append-only log recording every admin action, actor, target, reason, and timestamp.
45. **`moderation_flags`**: Stores automated safety flags (dowry text, contact leaks, scam patterns, report thresholds).
46. **`moderation_actions`**: Append-only record of safety actions (`hide`, `suspend`, `restore`, `ban`, `request_reverify`).
47. **`user_risk_scores`**: Stores versioned anti-fraud risk scores driving automatic throttling.
48. **`support_requests`**: Tracks user support and Grievance Officer tickets.
49. **`cms_contents`**: Stores editable FAQs, public pages, announcements, and consented success stories.
50. **`system_settings`**: Stores configurable weights, limits, expiry days, marriage-age flags, and manual approval toggles.

### Step 8: Verification & Family Delegates (DONE — 3 Tables)
51. **`verification_requests`**: Tracks photo/optional ID verification requests, results, appeals, and configurable expiry. Selfies use private storage; ID document types and match results are retained without ID images or numbers.
52. **`profile_delegates`**: Stores relative invitations, owner OTP consent, scoped permissions (`view_only`, `edit_profile`, `respond_to_interests`), expiry, and revocation timestamps.
53. **`delegate_consent_events`**: Records who invited, consented, changed scopes, or revoked access, including timestamps and granted scopes.

### Step 9: Privacy Rules, Lifecycle & Delivery Logs (DONE — 5 Tables)
54. **`hidden_from_rules`**: Stores silent mutual "hide my profile from" rules (by Matrimony ID, city, or employer name).
55. **`data_deletion_requests`**: Tracks account deletion requests, grace periods, and scheduled purge completion.
56. **`profile_outcomes`**: Records "I found my match" (engaged/married) status and separate, withdrawable success-story consent.
57. **`consent_records`**: Detailed versioned consent audit records for notices, channels, and sensitive attributes.
58. **`notification_delivery_logs`**: Tracks email/SMS/WhatsApp delivery attempts and statuses without logging private content.

### Step 10: Membership Plans & Payments (4 Tables)
59. **`membership_plans`**: Configurable plans (Free, Silver, Gold, Platinum) with prices and entitlement limits.
60. **`subscriptions`**: Tracks active, expired, and cancelled user memberships.
61. **`payments`**: Records Razorpay order IDs, payment IDs, amounts, statuses, and refund details.
62. **`payment_webhook_events`**: Idempotency table preventing duplicate Razorpay webhooks from double-activating a plan.
