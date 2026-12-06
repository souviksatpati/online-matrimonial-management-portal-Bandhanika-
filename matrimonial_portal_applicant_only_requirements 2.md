# Applicant-Only Online Matrimonial Portal
hi this is souvik


## Product Requirements Document (PRD) and Functional Specification

**Document version:** 1.1\
**Date:** 4 November 2026\
**Scope:** Applicant-facing matrimonial platform only\
**Status:** Revised specification (v1.1), updated after market review

------------------------------------------------------------------------

## Revision History and Review Summary [v1.1]

| Version | Date | Summary |
|---|---|---|
| 1.0 | 4 November 2026 | Initial applicant-only specification. |
| 1.1 | 4 November 2026 | Revised after a review against the Indian matrimonial market (Shaadi.com, BharatMatrimony, Jeevansathi) and the serious-intent dating segment (Aisle). Adds trust and safety, verification, family-managed profiles, reciprocal matching, interest lifecycle rules, chat anti-fraud guardrails, anti-scraping, additional profile fields, operational requirements and a revised MVP. |

**How to read this version.** Every heading, table or rule added or materially changed in v1.1 is marked **[v1.1]**. Unmarked content is carried over from v1.0. Section numbers from v1.0 are preserved; new material is added as subsections (for example 4.4 or 8.6) and as new Sections 26 to 30.

### Summary of v1.1 changes

1.  **Trust and safety operating model (10.3 to 10.5).** Reports must have a handler. Adds automated triage, a minimal restricted internal moderation toolset, enforcement thresholds, a grievance officer and honest report-status reporting.
2.  **Tiered verification (4.4).** Contact, photo and optional government-ID verification with truthful badges.
3.  **Anti-scraping and fraud controls (5.6, 9.5, 17.6).** Rate limits, graduated limits for new accounts, bot protection, scam detection in chat and risk scoring.
4.  **Interest lifecycle rules (8.6 to 8.10).** Expiry, cooldowns, daily limits, optional note, quiet decline, first-message control and a consent-based contact-sharing flow.
5.  **Reciprocal (two-way) matching and daily recommendations (6.4 to 6.6).**
6.  **Family-managed profiles (2.3).** Delegated access with the adult owner's consent and clear labelling.
7.  **Legal marriage-age policy decision (2.4).**
8.  **Additional profile and preference fields (Step 2, Step 6 additions).** Children, relocation, settlement plans, citizenship status, openness, languages, religion-specific fields and horoscope-ready fields.
9.  **Photo safety (Step 7 additions, 12.7).** Automated moderation, duplicate-photo detection and photo-access requests.
10. **Privacy additions (12.6 to 12.11).** Hide from specific people, safer-contact preferences, OTP login, two-factor authentication, inactivity and "found my match" flows.
11. **Notifications (11.3).** WhatsApp, DLT-compliant SMS, digests and notification privacy.
12. **Data model, API, business rules, security, legal, stack, roadmap and testing updates (Sections 14 to 22).**
13. **Revised MVP with a public-beta gate (Section 23).**
14. **New Sections 26 to 30.** Non-functional requirements, sustainability, open decisions, review traceability and competitive comparison.


------------------------------------------------------------------------

## 1. Product Overview

The product is an online matrimonial platform where eligible adult
applicants can create matrimonial profiles, discover potential partners,
manage partner preferences, express interest, and communicate only when
the other applicant accepts the connection request.

This specification covers the **Applicant Portal only**. There is no
Admin Portal, admin dashboard, admin role, or admin-management workflow
in this project scope.

The platform should be privacy-first, accessible on desktop and mobile,
and designed for users in India while allowing location and language
options to be configurable.

### 1.1 Main objectives

1.  Allow applicants to register and create detailed matrimonial
    profiles.
2.  Allow applicants to search and filter other visible profiles.
3.  Recommend profiles based on partner preferences.
4.  Provide an interest-request workflow.
5.  Enable messaging only after mutual permission.
6.  Protect personal information, photographs, and location details.
7.  Allow applicants to manage their profiles, privacy, consent, blocks,
    reports, and account lifecycle.

### 1.2 Out of scope

The following are not part of this version:

-   Admin portal or admin dashboard.
-   Admin-created or admin-edited applicant profiles.
-   Admin-managed verification queues.
-   Admin moderation console or any web portal for editing applicant data. **[v1.1]** A minimal restricted internal trust-and-safety toolset is required (Section 10.3).
-   Paid memberships, payment processing, and refunds.
-   Human-assisted matchmaking.
-   Voice/video calling.
-   Horoscope matching, unless added as a later optional module.

The platform may still use automated validation, automated
abuse-prevention controls, and a user-facing report process. These do
not require an admin portal in this specification.

**[v1.1] Clarification.** "No admin portal" means there is no user-facing or staff-facing web console for editing applicant data. It does not mean there is no trust-and-safety capability. A minimal, restricted, audited internal toolset for handling reports and enforcing automated flags is required (Section 10.3). That toolset can hide, suspend, restore or ban accounts and request re-verification. It cannot create or edit applicant profiles.

### 1.3 Market context and positioning [v1.1]

The Indian matrimonial market is led by Shaadi.com (People Interactive), BharatMatrimony and its community portals (Matrimony.com group) and Jeevansathi (Info Edge). Aisle represents a newer, dating-led segment for people seeking serious relationships. Incumbents typically monetise through paid memberships that gate contact and communication. The table summarises observations from public store listings and review sites. Feature availability varies by plan and changes often, so verify before using it externally (see Appendix B for detail).

| Capability | Typical incumbents (Shaadi.com, BharatMatrimony, Jeevansathi) | Aisle (dating-led) | This portal (v1.1) |
|---|---|---|---|
| Core model | Profile search, interests, paid communication tiers | Curated matches, serious-intent dating | Search and recommendations with free, mutual-consent chat |
| Community and language depth | Strong; community and regional portals | Not caste-first | Configurable reference data; i18n-ready |
| Verification | Verification badges offered, scope varies | Profile verification | Tiered, truthful badges (4.4) |
| Privacy controls | Hide number, restrict profile visibility, masked calling (BharatMatrimony) | Anonymous matches | Contact private by default, per-field consent (8.10) |
| Safety | Report and block; scam warnings vary | Women-first messaging option | Automated triage, chat guardrails, first-message control |
| Family involvement | Parents commonly manage profiles | Mostly individual | Delegated access with owner consent (2.3) |
| Horoscope | Commonly offered | Not core | Later module; fields are horoscope-ready |
| Assisted matchmaking | Paid service | Not core | Out of scope |
| Voice and video | In-app chat, phone and video offered by some | In-app | Out of scope; masked calling later |
| Monetisation | Premium plans | Subscription | None in this version; entitlement-ready (Section 27) |

**Differentiators to protect**

-   Free communication after mutual consent, enforced on the server.
-   Privacy by default, with optional sensitive fields.
-   Truthful badges: a badge states exactly what was verified.
-   Transparent, user-controlled matching.
-   Family-aware but adult-consent based.

**Where incumbents are ahead (gaps this version addresses or accepts)**

-   Scale and network effect. Mitigation: launch focused on a limited community or city cluster, and never seed production with fake or synthetic profiles.
-   Verification depth, community portals, horoscope and assisted services. Addressed in 4.4 and Section 23, or deferred knowingly.

### 1.4 Success metrics (KPIs) [v1.1]

| Metric | Definition |
|---|---|
| Activation rate | Registered users who publish a profile within 7 days |
| Interest acceptance rate | Accepted requests divided by resolved requests |
| Median time to first response | Time from request to accept or decline |
| Conversation rate | Accepted connections where both sides sent at least 3 messages |
| Report rate | Reports per 1,000 active profiles |
| Fake or removed profile rate | Profiles removed for fraud per 1,000 new profiles |
| Verified share | Share of active profiles at verification level 2 or above |
| 30-day retention | Active users 30 days after registration |

Targets should be set after a launch baseline exists. Analytics must follow the privacy rules in Section 26.

------------------------------------------------------------------------

## 2. User Roles and Access

### 2.1 Applicant

An applicant is an eligible adult using the platform to find a potential
marriage partner.

Applicants can:

-   Register and log in.
-   Create, view, and update their own profile.
-   Upload and manage their own photographs.
-   Set partner preferences.
-   Search and view profiles permitted by privacy settings.
-   Shortlist profiles.
-   Send, receive, accept, reject, and withdraw interest requests.
-   Chat with accepted connections.
-   Block and report other applicants.
-   Manage privacy, notification, consent, and account settings.
-   Request account deactivation or deletion.

### 2.2 Account eligibility

The service must be restricted to people aged 18 or older. The product
must also communicate that use of the service does not establish that a
person is legally eligible to marry; applicable marriage-age
requirements and other laws must be followed.

A parent or relative may create or manage a profile only on behalf of an
eligible adult and with that adult's knowledge and consent. A profile
must never be created for a minor.

### 2.3 Family-managed profiles [v1.1]

Parents, guardians and relatives commonly take part in matrimonial searches in India. The product supports this without weakening the adult applicant's control.

**Roles**

-   **Owner:** the eligible adult the profile represents. Always the legal account holder.
-   **Delegate:** a parent, guardian, sibling, relative or other person invited by the owner.

**Rules**

1.  A profile created by a relative stays in a *pending owner consent* state and is not published until the adult owner verifies their own mobile number and confirms the profile.
2.  Delegate access is granted only through an invitation the owner approves with an OTP sent to the owner's verified mobile number.
3.  Access is scoped: view-only, edit profile, or respond to interests. Messaging by a delegate is off by default.
4.  Where a delegate sends a message or response, it is labelled with the relationship (for example "Sent by family member") so no one is misled about who is writing.
5.  A delegate can never change the owner's email, mobile number or password, never export data and never delete the account without the owner's OTP.
6.  The owner can revoke any delegate at any time. Revocation takes effect immediately and ends active delegate sessions.
7.  Consent, scope and revocation events are logged with timestamps.
8.  The profile may optionally show a "Family-assisted" indicator, controlled by the owner.

### 2.4 Legal marriage-age policy [v1.1]

India's Prohibition of Child Marriage Act, 2006 sets different minimum marriage ages for women (18) and men (21). Proposals to change this have been discussed, so confirm the current position with counsel before launch.

| Option | Behaviour |
|---|---|
| A | Registration at 18 or above with a notice only (v1.0 behaviour) |
| B (recommended, subject to legal review) | Registration at 18 or above. Men under 21 can browse but cannot send or receive interest requests until they turn 21. The rule is controlled by a configuration flag. |
| C | Block registration under the higher age |

The decision is tracked in Section 28.

------------------------------------------------------------------------

## 3. Applicant Registration and Onboarding

Registration should be divided into clear steps. Applicants should be
able to save progress and continue later, subject to secure session
handling.

### Step 1: Account Registration

  -----------------------------------------------------------------------
  Field                   Required?               Validation / Notes
  ----------------------- ----------------------- -----------------------
  Full name               Yes                     Trim spaces; reasonable
                                                  length

  Email address           Yes                     Valid format; unique

  Mobile number           Yes                     Valid country code and
                                                  number; unique

  Password                Yes                     Enforce a secure
                                                  password policy

  Confirm password        Yes                     Must match password

  Gender                  Yes                     Configurable options

  Date of birth           Yes                     Must establish age 18+

  Profile created by      Yes                     Self, parent, guardian,
                                                  sibling, relative, or
                                                  other

  Terms acceptance        Yes                     Record version and
                                                  timestamp

  Privacy notice          Yes, as applicable      Record purpose,
  acknowledgement /                               version, and timestamp
  consent                                         
  -----------------------------------------------------------------------

**Account security requirements**

-   Store passwords using Argon2id or bcrypt with a suitable work
    factor.
-   Never store plain-text passwords.
-   Verify email and mobile number using one-time codes.
-   OTPs must expire, be single-use, and have resend and attempt limits.
-   Avoid revealing whether an email or mobile number is registered in
    password-recovery responses.
-   Apply rate limiting to registration, login, OTP, and password-reset
    endpoints.
-   Provide secure logout and session invalidation.
-   Support password reset through a verified channel.
-   **[v1.1]** Offer mobile-number OTP login as an alternative to password login, with the same rate and attempt limits.
-   **[v1.1]** Optional sign-in with Google, linked only by a verified email. Never auto-merge accounts on an unverified email.
-   **[v1.1]** Optional second factor: authenticator app (TOTP) or passkey. Require re-authentication for sensitive actions.
-   **[v1.1]** Send new-device login alerts with a "this wasn't me" link that revokes sessions.
-   **[v1.1]** Block disposable email domains. Apply extra verification for mobile numbers from virtual or VOIP ranges where detectable.
-   **[v1.1]** Use a bot-protection challenge (for example Cloudflare Turnstile or hCaptcha) after suspicious activity rather than for every user.

### Step 2: Personal Information

  -----------------------------------------------------------------------
  Field                   Required?               Notes
  ----------------------- ----------------------- -----------------------
  Main profile photo      Optional at initial     Apply photo visibility
                          registration;           settings
                          configurable            
                          requirement before      
                          publishing              

  Additional photos       Optional                Multiple image records

  Height                  Optional                Use consistent units

  Weight                  Optional                Sensitive and
                                                  potentially
                                                  unnecessary; keep
                                                  optional

  Marital status          Yes                     Never married,
                                                  divorced, widowed,
                                                  separated, or other

  Religion                Optional                User-disclosed

  Mother tongue           Optional                Configurable list plus
                                                  other

  Community               Optional                User-disclosed

  Caste                   Optional                Optional and
                                                  privacy-controlled

  Sub-caste               Optional                Optional and
                                                  privacy-controlled

  Manglik status          Optional                Yes, no, don't know,
                                                  not applicable

  Diet                    Optional                Vegetarian,
                                                  non-vegetarian,
                                                  eggetarian, vegan,
                                                  other

  Smoking habit           Optional                No, occasionally, yes,
                                                  prefer not to say

  Drinking habit          Optional                No, occasionally, yes,
                                                  prefer not to say

  Blood group             Optional                Consider omitting
                                                  unless there is a clear
                                                  product need

  Disability information  Optional                Prefer not to say
                                                  option; collect only
                                                  with a clear purpose

  About yourself          Optional                Character limit and
                                                  content rules

  Hobbies and interests   Optional                Multi-select and free
                                                  text

  Lifestyle description   Optional                Free text
  -----------------------------------------------------------------------

### Step 2 additional fields [v1.1]

All fields below are optional unless stated. Sensitive fields use the same visibility controls as caste (Section 12).

| Field | Required? | Notes |
|---|---|---|
| Children | Required if marital status is divorced, widowed or separated | Number; living with applicant or not; prefer not to say |
| Willing to relocate | Optional | Yes, no, depends; optional city or country |
| Plans to settle abroad | Optional | Yes, no, open |
| Citizenship or residency status | Optional | Indian citizen, OCI, PIO, NRI, work visa and similar. Never collect passport or visa numbers or documents |
| Openness to inter-caste, inter-faith or inter-community | Optional | Yes, no, open, prefer not to say |
| Wants children | Optional | Yes, no, open, prefer not to say |
| Preferred wedding timeline | Optional | Within 6 months, within 1 year, later, flexible |
| Languages known | Optional | Multi-select, proficiency optional |
| Religion-specific details | Optional | For example gotra, sect, maslak, denomination. Driven by `reference_values` per religion |
| Birth time and birth place | Optional | Horoscope-ready only. Encrypted, private by default, unused until a horoscope module exists |

### Step 3: Education and Career

**Education fields**

-   Highest education.
-   Degree or qualification.
-   College or university.
-   Other qualifications.
-   Education description.
-   Optional year of completion.

Allow multiple education records rather than restricting an applicant to
one qualification.

**Career fields**

-   Occupation.
-   Employment type: government, private, business, self-employed,
    freelance, student, not working, other.
-   Company or organization name.
-   Job designation.
-   Annual income range.
-   Work location.
-   Career description.

Allow multiple career records or a current-career record with optional
history. Income should be an optional range, not necessarily an exact
amount.

**[v1.1] Employer and income privacy**

-   Allow showing only the industry or employer type instead of the company name, with an option to hide the company name from search results.
-   Income is shown only as a range, with a separate choice to reveal it only to accepted connections.
-   Do not accept income documents. Income is self-declared and must not be labelled as verified unless a real verification event occurred.

### Step 4: Family Information

-   Father's name and occupation.
-   Mother's name and occupation.
-   Family type: joint or nuclear.
-   Family status: configurable categories.
-   Family values: traditional, moderate, liberal, or self-described.
-   Number of brothers.
-   Number of sisters.
-   Number of married brothers.
-   Number of married sisters.
-   Family residence.
-   Native place.
-   About family.

Avoid collecting family members' contact details unless there is a
clearly justified need and appropriate consent.

### Step 5: Address and Location

Use dependent location fields:

`Country → State → District → City → Area / Locality`

Additional fields:

-   PIN code.
-   Native place.
-   Current residence type: own, rented, other.

**Privacy rule:** Do not show a full residential address, PIN code,
exact locality, or precise coordinates publicly. Search results should
use a broad location such as city or district, depending on the
applicant's privacy settings.

### Step 6: Partner Preferences

  -----------------------------------------------------------------------------
  Field                         Required?               Notes
  ----------------------------- ----------------------- -----------------------
  Preferred gender              Optional                Include no preference

  Minimum preferred age         Optional                Validate range

  Maximum preferred age         Optional                Must be \>= minimum

  Minimum preferred height      Optional                Validate range

  Maximum preferred height      Optional                Must be \>= minimum

  Preferred religion            Optional                Multiple selections or
                                                        no preference

  Preferred mother tongue       Optional                Multiple selections

  Preferred community           Optional                Optional

  Preferred caste               Optional                Optional

  Preferred marital status      Optional                Multiple selections

  Preferred education           Optional                Multiple selections or
                                                        minimum level

  Preferred occupation          Optional                Multiple selections

  Preferred employment type     Optional                Multiple selections

  Minimum annual income         Optional                Use ranges

  Preferred                     Optional                Hierarchical location
  country/state/district/city                           

  Preferred diet                Optional                Multiple selections

  Preferred smoking habit       Optional                Optional

  Preferred drinking habit      Optional                Optional

  Manglik preference            Optional                Yes, no, no preference

  Other expectations            Optional                Free text

  Desired life partner          Optional                Free text
  description                                           
  -----------------------------------------------------------------------------

For each preference, allow the applicant to identify it as:

-   **Must have:** used as a strict filter where technically
    appropriate.
-   **Preferred:** used to rank recommendations.
-   **No preference:** does not affect matching.

Applicants must be able to edit preferences at any time.

### Step 6 additional preference fields [v1.1]

| Field | Required? | Notes |
|---|---|---|
| Acceptable if partner has children | Optional | Yes, no, open |
| Wants children | Optional | Yes, no, open, no preference |
| Willing to relocate | Optional | Yes, no, open, no preference |
| Open to inter-caste, inter-faith or inter-community | Optional | Yes, no, open, no preference |
| Languages known | Optional | Multi-select |
| Settle abroad | Optional | Yes, no, open, no preference |
| Verified profiles only | Optional | Limits results to verification level 2 or above |
| Profiles with photo only | Optional | Boolean |
| Exclude same gotra | Optional | Applies only where gotra is disclosed |

Preference marks (must-have, preferred, no preference) apply to these fields too. Recommendations also apply the reciprocal check in 6.4.

### Step 7: Photos

-   Main profile photo.
-   Additional photos.
-   Upload, preview, reorder, and delete.
-   Photo visibility controls.
-   Optional private gallery.
-   Consent and rights confirmation before upload.
-   File type, size, and image-dimension validation.
-   Strip image metadata such as GPS coordinates before storage or
    display.
-   Store images in private object storage and serve them through
    authorized, expiring access URLs.
-   Do not expose raw storage paths or public bucket listings.

### Step 7 additional photo safety requirements [v1.1]

-   Run automated checks on every upload: explicit-content detection, face-presence check on the main photo, minimum resolution and quality, and detection of ID-card or screenshot images.
-   Detect duplicate and stolen photos using perceptual hashes compared across accounts. A high-similarity match triggers a flag and a photo-verification requirement rather than an automatic ban. Allow appeal.
-   Photo states: `pending_scan`, `approved`, `rejected`, `quarantined`. Only `approved` photos are served.
-   Support photo-access requests and optional blur-until-connected (see 12.7).
-   Optional later enhancement: low-visibility viewer-specific watermarks on served photos to deter re-sharing.

### Step 8: Review and Publish

Before publishing, show a profile preview and a checklist of incomplete
fields.

The applicant should be able to:

-   Go back and edit any step.
-   Review privacy settings.
-   Confirm the accuracy of submitted information.
-   Publish the profile.
-   Save as draft.

The platform should not imply that a profile is independently
identity-verified unless a real verification process has taken place.

------------------------------------------------------------------------

## 4. Profile Management

### 4.1 Applicant profile page

A profile may display the following, subject to the owner's privacy
settings:

-   Main photo.
-   Matrimony ID.
-   Display name or chosen display format.
-   Age or age range.
-   Height.
-   Marital status.
-   Religion, language, and community if disclosed.
-   Education.
-   Occupation.
-   General location.
-   About me.
-   Family details.
-   Lifestyle information.
-   Additional photos if access is permitted.
-   Profile last updated date.
-   Verification indicators only where verification actually occurred.

### 4.2 Profile actions

Applicants should be able to:

-   View their profile as another applicant would see it.
-   Edit profile sections.
-   Save incomplete changes.
-   Preview before publishing.
-   Hide or pause their profile.
-   Delete photographs.
-   Replace the main photograph.
-   Download their profile information.
-   See profile completion percentage.

### 4.3 Profile completion

A configurable completion score can be calculated from selected profile
sections.

Example:

  Section                  Example weight
  ---------------------- ----------------
  Basic information                   15%
  Personal details                    20%
  Education and career                15%
  Family details                      15%
  Location                            10%
  Partner preferences                 15%
  Photos                              10%
  **Total**                      **100%**

Do not penalize applicants for not providing optional sensitive
information. Completion should encourage useful details, not pressure
users to disclose private data.

### 4.4 Verification tiers [v1.1]

The platform must not show a badge unless a real verification event occurred. A badge states exactly what was verified.

| Level | Verification | Badge text | Data retained |
|---|---|---|---|
| 0 | Registered | None | Account data |
| 1 | Email and mobile OTP | Contact verified | Verification timestamps |
| 2 | Selfie liveness check matched to the profile photo, via a licensed vendor | Photo verified | Result, timestamp and vendor reference. Selfie deleted after verification per policy |
| 3 | Optional government-ID check through a consent-based route such as DigiLocker | ID verified | Result, document type and name/DOB match result only. Never store Aadhaar numbers or document images |
| 4 (later) | Work email domain, education or professional profile | Work email verified | Result and timestamp |

**Rules**

1.  Verification is optional but improves visibility and unlocks higher limits (8.6).
2.  Verified details are never displayed, only the badge.
3.  Re-verification is required after a mobile number change and after a configurable period (for example 24 months).
4.  Failed or disputed verifications have an automated appeal path with vendor-side manual review.
5.  Verification confirms identity attributes only. It is not a background check, and the UI must not imply otherwise.
6.  A "Verified only" filter is available in search and preferences.

### 4.5 Profile content rules [v1.1]

Applicable to the About me, About family, Other expectations and Desired partner free-text fields.

-   Dowry demands or expectations are prohibited and detected automatically (Dowry Prohibition Act, 1961).
-   Phone numbers, email addresses, social handles, UPI IDs and external links are detected and blocked or masked before a connection exists.
-   Sexually explicit text, harassment and discriminatory abuse are prohibited.
-   Claims of verification, impersonation and third-party photos are prohibited.
-   Automated text checks run on save. Users can report content, and flagged content is queued per 10.3.

------------------------------------------------------------------------

## 5. Search and Discover Profiles

### 5.1 Search filters

**Basic filters**

-   Preferred gender.
-   Minimum and maximum age.
-   Minimum and maximum height.
-   Marital status.
-   Country.
-   State.
-   District.
-   City.

**Additional filters**

-   Religion.
-   Mother tongue.
-   Community and caste, if the applicant chooses to use these fields.
-   Education.
-   Occupation.
-   Employment type.
-   Income range.
-   Diet.
-   Smoking and drinking preferences.
-   Manglik status, if applicable.

Sensitive filters should be optional, transparent, and controlled by
user choice. Do not infer undisclosed characteristics.

### 5.2 Search result card

Each result card may show:

-   Profile photo, if visible.
-   Matrimony ID.
-   Display name.
-   Age.
-   Height.
-   Marital status.
-   Education.
-   Occupation.
-   General location.
-   Disclosed profile highlights.
-   Verification indicator, only if supported by an actual verification
    process.

Actions:

1.  View profile.
2.  Shortlist.
3.  Express interest.
4.  Hide profile.
5.  Report profile.

### 5.3 Search functionality

-   Apply multiple filters together.
-   Clear all filters.
-   Sort by recently joined.
-   Sort by recently updated.
-   Sort by relevance or preference match.
-   Pagination or infinite scrolling.
-   Save searches.
-   View recent searches.
-   Exclude blocked profiles.
-   Exclude hidden profiles.
-   Avoid showing profiles the applicant has rejected or hidden, where
    appropriate.
-   Respect the profile owner's visibility settings on every search
    request.

### 5.4 Saved searches

An applicant can save a search with:

-   Search name.
-   Filter criteria.
-   Created date.
-   Last used date.
-   Optional alert preference.

The applicant can edit, run, or delete a saved search.

### 5.5 Additional search capabilities [v1.1]

-   Search by exact Matrimony ID. Returns a result only if the profile is visible to the searcher, and is rate-limited.
-   Toggles: Verified only, With photo, Recently active (7 or 30 days), Newly joined, Online now (only for users who enabled online status), Mutual matches (6.4), Exclude already contacted.
-   Deal-breaker filters map to the must-have preference mark.
-   Free-text keyword search of profile text is an opt-in later enhancement.

### 5.6 Anti-scraping controls [v1.1]

Matrimonial data is a prime scraping target. Required controls:

1.  Per-account, per-device and per-IP rate limits on search, profile views and Matrimony ID lookups.
2.  Graduated limits: new and unverified accounts get lower daily profile-view and search caps, raised as verification level and account age grow.
3.  Maximum pagination depth per query (for example 200 results).
4.  Bot detection and behavioural flagging for rapid sequential viewing or systematic enumeration.
5.  Non-sequential internal IDs and random Matrimony IDs.
6.  No anonymous access to profiles. Profile pages are `noindex` and never listed in sitemaps.
7.  Photo URLs are signed, short-lived and tied to the session.
8.  Append-only audit log of bulk access, with alerts on anomalies.
9.  Search and recommendation APIs return only fields the viewer is allowed to see, from a dedicated read model (see 14.5).

------------------------------------------------------------------------

## 6. Matching and Recommendation Engine

Use two stages: eligibility filtering and preference ranking.

### 6.1 Stage A: Eligibility and visibility filtering

Exclude profiles that:

-   Are not published.
-   Are deactivated or suspended by automated account controls.
-   Are hidden from the searching applicant.
-   Have blocked the searching applicant.
-   Are blocked by the searching applicant.
-   Do not satisfy essential eligibility requirements.
-   Do not satisfy a clearly marked must-have preference.
-   Are otherwise not visible under the owner's privacy settings.

The server must enforce these conditions. Hiding a profile in the
browser is not sufficient.

### 6.2 Stage B: Preference ranking

Rank eligible profiles based on the preferences applicants voluntarily
set.

An illustrative configurable scoring model:

  Preference category                 Example weight
  --------------------------------- ----------------
  Age range                                      15%
  Education                                      15%
  Religion/community, if selected                15%
  Location                                       15%
  Occupation                                     15%
  Mother tongue                                  10%
  Lifestyle                                      10%
  Other preferences                               5%
  **Total**                                 **100%**

These weights are examples only. They should be configurable,
transparent, and not treated as a measure of a person's worth or
likelihood of a successful marriage.

### 6.3 Match display

Show:

-   Preference match percentage or label.
-   Criteria that matched.
-   Criteria not supplied.
-   Preferences that were flexible.
-   A note that recommendations are suggestions, not guarantees.

Do not reveal private information or undisclosed attributes to explain a
match.

### 6.4 Reciprocal (two-way) matching [v1.1]

Stage B is extended so that matching is evaluated in both directions.

1.  Compute `score(A to B)` and `score(B to A)` using each person's disclosed preferences.
2.  A profile is recommended to A only if A satisfies B's must-have preferences, where B has set any. Never reveal B's preferences or which criterion failed.
3.  Label a recommendation **Mutual match** when both scores exceed a configurable threshold. Rank by the lower of the two scores (or the harmonic mean) so one-sided matches do not dominate.
4.  Explicit search by filters shows all visible profiles. Reciprocal filtering applies to recommendations and "Mutual matches" only.
5.  Be transparent. In preferences, explain that must-haves can reduce how many people see the profile in recommendations.

### 6.5 Daily recommendations and exposure fairness [v1.1]

-   Provide a curated daily set (for example 10 to 20 profiles) refreshed at a fixed time, with no repeats and with the reasons for each match shown.
-   New users get a welcome set based on whatever preferences they have provided.
-   Cap how many recommendations and new interests a single profile can receive per day so popular profiles are not overwhelmed. Recipients can pause inbound interests (8.6).

### 6.6 Private feedback signals [v1.1]

-   Users can mark "Not interested" with an optional reason (age, location, education, lifestyle, family, other).
-   Signals improve that user's own recommendations only. They are never shown to the other person.
-   The system must not infer undisclosed sensitive attributes such as religion or caste from behaviour.
-   Users can reset or switch off learned signals.

------------------------------------------------------------------------

## 7. Shortlist, Favourites, and Profile Views

### 7.1 Shortlist

Applicants can:

-   Add a profile to shortlist.
-   Remove it.
-   View all shortlisted profiles.
-   Add an optional private note.
-   Sort by date added.

Private notes must be visible only to their author.

### 7.2 Recently viewed profiles

Maintain a limited profile-view history with:

-   Profile ID.
-   Viewer ID.
-   View timestamp.

Provide a setting to control whether profile views are visible to the
profile owner. Apply a documented retention period and allow the
applicant to clear their own history where appropriate.

### 7.3 Profile-view notifications

If enabled by the profile owner, notify them when another applicant
views their profile. Do not reveal profile views when the viewer has
chosen a privacy mode that prevents it, if such a mode is offered.

### 7.4 Who viewed me and who shortlisted me [v1.1]

-   Viewers can be seen only if the owner also lets others see their own views (reciprocal visibility). Otherwise show a count only.
-   Shortlisted-me shows a count only, unless the shortlister has chosen to be visible.
-   Default retention is 90 days and is configurable. Users can clear their own history.

------------------------------------------------------------------------

## 8. Mutual Interest and Permission-Based Communication

This is a core product feature.

### 8.1 Main rule

**No applicant can send a direct message to another applicant before the
recipient accepts an interest request.**

A connection is established only after the recipient accepts the
request. Acceptance grants in-app communication permission, subject to
blocking, safety controls, and any additional privacy settings.

### 8.2 Interest request workflow

1.  Applicant A searches for Applicant B.
2.  Applicant A opens B's profile.
3.  Applicant A selects **Express Interest**.
4.  The platform creates an interest request.
5.  Applicant B receives an in-app notification.
6.  Applicant B can Accept, Reject, or leave it Pending.
7.  If B accepts, the platform creates or activates a connection.
8.  A conversation becomes available to both applicants.
9.  If B rejects, chat remains unavailable.
10. If A withdraws before acceptance, the request becomes Withdrawn.

### 8.3 Interest request statuses

  Status      Meaning                        Chat allowed?
  ----------- ------------------------------ ---------------
  Pending     Awaiting recipient response    No
  Accepted    Recipient accepted             Yes
  Rejected    Recipient declined             No
  Withdrawn   Sender cancelled request       No
  Expired     Request expired                No
  Blocked     A block prevents interaction   No

### 8.4 Required rules

-   Prevent duplicate active requests between the same two applicants.
-   Prevent applicants from sending interest to themselves.
-   Allow a sender to withdraw a pending request.
-   Allow a recipient to accept or reject.
-   Do not reveal a rejection reason unless the recipient explicitly
    chooses to share one.
-   Do not create a conversation on a pending or rejected request.
-   If either party blocks the other, immediately disable messaging and
    further requests.
-   If either account is deactivated, apply the documented connection
    policy.
-   If a connection is removed, prevent new messages.
-   Record status changes and timestamps.
-   Use database transactions to avoid duplicate connections during
    simultaneous actions.

### 8.5 Applicant interest pages

Create separate pages or tabs:

-   Received interests.
-   Sent interests.
-   Accepted interests.
-   Rejected requests, optionally hidden from the default view.
-   Withdrawn requests.

### 8.6 Request lifecycle and limits [v1.1]

All values are configurable defaults, not hard-coded.

| Rule | Default |
|---|---|
| Pending request expiry | 30 days, with a reminder to the recipient at day 7 and an expiry notice 3 days before |
| Re-send cooldown after Rejected or Expired | 90 days |
| Re-send cooldown after Withdrawn | 7 days |
| Daily outbound interests, unverified | 5 |
| Daily outbound interests, level 1 and above | 20 |
| Maximum outstanding pending outbound requests | 100 |
| Inbound cap per profile per day | 30 (see 6.5) |

Recipients can switch on "Pause new interests". Expiry is processed by a scheduled job and recorded with timestamps. Use database constraints (a unique partial index on the unordered active pair) in addition to transactions.

### 8.7 Interest with an optional note [v1.1]

-   A sender may attach a note of up to 200 characters, or choose a template.
-   The note is checked for contact details, links and abuse (4.5).
-   A note is shown with the request only. It does not open chat.

### 8.8 Response options [v1.1]

-   Recipients can **Accept**, **Decline** or **Reply later**.
-   A recipient setting controls whether the sender is notified of a decline. The default is a neutral notice ("This request was not accepted"). A quiet option, where the sender only sees the request expire, can be switched on.
-   No rejection reason is shown unless the recipient chooses to share one.

### 8.9 First-message and contact-permission controls [v1.1]

-   Any user can set "I will send the first message" or "Let them message first". The other party cannot send until the first message arrives, or until 72 hours pass if configured.
-   Users can limit who may send interests: verified only, those who match their must-haves, or those with a photo.
-   These controls are gender-neutral and support, but are not limited to, women-first messaging.

### 8.10 Contact sharing flow [v1.1]

Acceptance never reveals contact details. After a connection exists:

1.  Either party can send a "Request to share" for a specific field (phone, email).
2.  The other party approves or declines per field, optionally with an expiry.
3.  Only the approved field is revealed. The event is logged with a timestamp.
4.  Sharing can be revoked. Warn that anything already seen cannot be unseen.
5.  Show safe-meeting guidance (public place, tell family or friends, never transfer money) before the first contact share and before any meeting.
6.  Future option: masked or relay calling so numbers stay hidden.

------------------------------------------------------------------------

## 9. In-App Messaging

### 9.1 Access control

The backend must verify all of the following before allowing a message:

1.  Sender is authenticated.
2.  Sender and recipient are eligible active accounts.
3.  An accepted connection exists between them.
4.  Neither applicant has blocked the other.
5.  The conversation is not disabled.
6.  The sender is permitted to use the messaging feature.

Never rely only on frontend checks.

### 9.2 Chat functionality

-   One-to-one text chat.
-   Conversation list.
-   Unread message count.
-   Message timestamps.
-   Read receipts, configurable.
-   Typing indicator, optional.
-   Message notifications.
-   Report conversation.
-   Block applicant.
-   Disconnect.
-   Delete or hide a conversation from the user's own view, subject to
    legal retention requirements.

### 9.3 Messaging safety

-   Rate-limit messages and new conversations.
-   Prevent spam and automated bulk messaging.
-   Provide report and block actions in the conversation.
-   Support user-controlled notification settings.
-   Do not expose mobile numbers or email addresses automatically.
-   Explain how messages are stored and retained.
-   Restrict internal access to message content.
-   Define a clear process for handling reported conversations.
-   Do not promise end-to-end encryption unless it is actually
    implemented and independently assessed.

### 9.4 Conversation states

-   Active.
-   Muted by one participant.
-   Disconnected.
-   Blocked.
-   Closed due to account deactivation.

### 9.5 Chat guardrails and anti-fraud [v1.1]

-   Detect and mask phone numbers, email addresses, UPI IDs, social handles and external links in the first N messages (for example 10), or until contact sharing is approved (8.10). Tell the sender why.
-   Detect money, gift, investment, crypto, visa-fee and urgent-help patterns. Show an inline scam warning and raise the account risk score. Repeat offences lead to throttling (10.4).
-   Limit unreplied messages (for example 3 until the other person replies).
-   Text only in this version. Images, files and voice notes are not supported. Any future media sharing needs opt-in and scanning.
-   Rate limits on new conversations scale with verification level.
-   Feed account age, verification level, report history, message velocity and duplicate text across recipients into a risk score that drives automatic throttling.
-   Show a safety banner at the start of every conversation.
-   Messages sent by a delegate are labelled (2.3).
-   Reporting a conversation lets the reporter attach recent messages as evidence, with their consent. This avoids routine internal reading of message content.
-   Respect quiet-hours settings for notifications.

------------------------------------------------------------------------

## 10. Blocking and Reporting

### 10.1 Block applicant

When A blocks B:

-   B cannot send A interest requests.
-   B cannot message A.
-   A and B should not appear in each other's recommendations or
    searches.
-   Existing communication is disabled.
-   The block is private; do not reveal unnecessary details to the
    blocked person.
-   A can manage and unblock accounts from settings, subject to platform
    rules.

### 10.2 Report applicant

Report categories:

-   Fake or misleading profile.
-   Impersonation.
-   Harassment.
-   Spam.
-   Inappropriate photograph.
-   Threatening or abusive communication.
-   Suspicious behaviour.
-   Other.

Report form:

-   Reported profile or conversation.
-   Reason.
-   Optional description.
-   Optional supporting evidence.
-   Submission timestamp.

Because this version has no admin portal, reports need a defined
user-facing support and safety process. A report must not be presented
as reviewed or resolved until an actual support process has handled it.
If no human support process exists, state that limitation clearly and do
not promise investigation or enforcement.

### 10.3 Trust and safety operating model [v1.1]

A report with no handler damages trust. This version therefore requires:

1.  **Automated triage.** Categorise, deduplicate and score reports on arrival.
2.  **Minimal internal toolset.** A restricted, audited service (not an applicant-facing portal) for reviewing reports and flags. Actions are limited to hide, suspend, restore, ban and request re-verification. It cannot edit applicant profile content.
3.  **Staffing.** Name an accountable owner and an on-call reviewer at launch. Outsource or add reviewers as volume grows.
4.  **Service targets.** Acknowledge reports within 24 hours. Act on severe categories (threats, impersonation, anything suggesting a minor) within 24 hours. Handle other categories within 7 days.
5.  **Honest status.** Show reporters one of: Received, Under review, Action taken, No action, Closed. Never show Action taken unless action actually occurred. Do not disclose details about the reported person.
6.  **Least privilege and audit.** Every internal action is logged with actor, reason and timestamp. Permanent bans need two reviewers.
7.  **Appeals.** Users affected by an enforcement action can appeal once.
8.  **Law-enforcement requests.** Define an intake and verification process with legal review.
9.  **Evidence retention.** Define retention for reports, evidence and enforcement records.

### 10.4 Automated enforcement thresholds [v1.1]

Illustrative defaults, reviewed regularly:

| Trigger | Automatic action |
|---|---|
| 3 or more independent reports of fake or impersonation within 7 days | Hide the profile pending review |
| Any report containing threat language | Move to the expedited queue |
| Scam flags on a new account | Limit messaging and new interests |
| 5 or more blocks from distinct users within 7 days | Throttle new interests |
| Photo hash matches another account | Require photo verification before the profile appears in search |
| Reporter with a high false-report rate | Lower priority in the queue. Do not penalise the reporter |

### 10.5 Grievance officer, support and Safety Center [v1.1]

-   Publish a designated grievance officer and contact details. Acknowledge complaints within 24 hours and resolve them within the period the applicable rules require (commonly 15 days; confirm with counsel).
-   Provide an in-app Safety Center with scam awareness, safe-meeting tips and links to official help. Examples to verify before publishing: the National Cyber Crime Reporting Portal (cybercrime.gov.in) with helpline 1930, and the Women Helpline 181.
-   Support requests are tracked in `support_requests` with status history.

------------------------------------------------------------------------

## 11. Notifications

### 11.1 Notification types

  -----------------------------------------------------------------------
  Event                               Notification
  ----------------------------------- -----------------------------------
  New interest received               Someone expressed interest

  Interest accepted                   Your interest was accepted

  Interest rejected                   Your request was declined, if
                                      notification is enabled

  New message                         You received a message

  New recommendation                  A new suggested profile is
                                      available

  Profile update reminder             Your profile may need updating

  OTP request                         Verification code

  Account security event              New login or password change
  -----------------------------------------------------------------------

### 11.2 Notification channels

-   In-app notifications.
-   Email notifications.
-   SMS only where needed and consented to.
-   Push notifications in a future mobile application.

Allow applicants to control optional notifications. Essential security
and account messages may be treated separately from marketing
notifications.

### 11.3 Channels, new events and notification privacy [v1.1]

**Channels**

-   **WhatsApp:** through the official Business API with approved templates and explicit opt-in. WhatsApp is the dominant messaging channel in India.
-   **SMS:** requires DLT registration (sender ID and templates) under TRAI rules. Use for OTP and critical alerts.
-   **Email:** transactional messages plus optional daily or weekly digests.
-   Frequency caps, quiet hours and one-click unsubscribe for non-essential messages. No marketing messages without separate consent.

**Additional events**

| Event | Notes |
|---|---|
| Verification result | Passed, failed, needs retry |
| Report status update | Uses the honest statuses in 10.3 |
| Interest expiring soon | Reminder at day 7 and notice 3 days before expiry |
| Daily matches ready | Respect the notification preference |
| New login or device | With a "this wasn't me" link |
| Delegate access requested | Needs owner OTP approval |
| Contact-share request | Per field (8.10) |
| Photo-access request | See 12.7 |
| Profile hidden by a safety check | Explains the next step and the appeal path |

**Privacy.** SMS, WhatsApp and push previews must not contain names, photos or other sensitive details. Support a lock-screen privacy mode.

------------------------------------------------------------------------

## 12. Privacy and Account Settings

### 12.1 Profile visibility

Options:

-   Visible to eligible registered applicants.
-   Visible only under selected privacy conditions.
-   Hidden / paused.

Avoid a setting called "Public" if it means search engines or anonymous
visitors can access sensitive matrimonial profile details. Explain
visibility in plain language.

### 12.2 Contact visibility

Separate settings for:

-   Mobile number.
-   Email address.
-   Profile photos.
-   Additional photo gallery.
-   Online status.
-   Last seen.
-   Profile-view visibility.

Contact details should remain private by default. Acceptance of an
interest request should not automatically reveal contact details.

### 12.3 Who can contact me?

Possible options:

-   Applicants who match selected preferences.
-   Applicants whose interest I accept.
-   No one while my profile is paused.

The mutual-interest rule remains mandatory regardless of the chosen
option.

### 12.4 Account management

-   Change password.
-   Change email with re-verification.
-   Change mobile number with re-verification.
-   View active sessions.
-   Sign out from other sessions.
-   Download personal data.
-   Deactivate account.
-   Request account deletion.
-   Withdraw consent where applicable.
-   Manage blocked applicants.
-   Manage notification preferences.

### 12.5 Deactivation versus deletion

**Deactivation**

-   Hides the profile.
-   Prevents new interest requests.
-   Disables new conversations.
-   Retains account data only according to the disclosed policy.
-   Allows reactivation if supported.

**Deletion**

-   Starts a verified deletion workflow.
-   Deletes or anonymizes personal data according to applicable law and
    legitimate retention obligations.
-   Revokes sessions and access.
-   Removes profile visibility promptly.
-   Explains what data may be retained and why.
-   Confirms completion only after the deletion process is actually
    complete.

### 12.6 Hide my profile from specific people [v1.1]

-   Owners can hide their profile from specific Matrimony IDs. Optional coarse rules by city or by employer name (matched on self-declared company) cover people the owner does not want to be seen by, such as relatives, colleagues or exes.
-   Hiding is silent and mutual in effect: neither side sees the other in search, recommendations or requests.
-   It is separate from blocking and does not notify the other person. Existing requests between the pair are closed neutrally.
-   Contact-list upload is not used, to avoid unnecessary personal data handling.

### 12.7 Photo-access requests [v1.1]

-   Owners can make the gallery private. Others can request access, and the owner approves or declines per person.
-   Optional blur-until-connected for the main photo.
-   Approvals can be revoked. Access events are logged.

### 12.8 Safer-contact preferences [v1.1]

-   Who can send interests: verified only, matches my must-haves only, with photo only.
-   First-message control (8.9).
-   Pause new interests (8.6).
-   Online status and last-active visibility toggles.

### 12.9 Account security [v1.1]

-   Mobile OTP login, optional TOTP or passkey, device list with remote sign-out, and new-device alerts.
-   Account recovery when the mobile number is lost: verified email plus a 72-hour cooling-off with notifications to both channels.
-   SIM-swap awareness: after a mobile number change, require re-verification and apply a cooldown on sensitive actions.

### 12.10 Inactivity policy [v1.1]

-   After a configurable inactivity period (for example 180 days), notify the user and then hide the profile until they return.
-   After a longer period (for example 24 months), send a final notice and follow the retention and deletion policy (Section 18).

### 12.11 "I found my match" flow [v1.1]

-   Users can mark themselves as engaged or married. The profile is hidden and pending requests are closed with a neutral notice.
-   A success story is published only with explicit, separate consent from the user and can be withdrawn.
-   Offer a simple option to reactivate later.

------------------------------------------------------------------------

## 13. Applicant Dashboard

The dashboard should provide a clear overview.

### Suggested dashboard sections

1.  Profile completion percentage.
2.  Profile visibility status.
3.  Profile verification status, if applicable.
4.  Recommended matches.
5.  Recently joined profiles.
6.  Received interests.
7.  Sent interests.
8.  Accepted connections.
9.  Unread messages.
10. Shortlisted profiles.
11. Recent profile activity.
12. Privacy and account reminders.

The dashboard must not display private details from other applicants
unless the viewer is authorized to see them.

### 13.3 Dashboard additions [v1.1]

-   Verification progress card with the next recommended step.
-   Daily matches card (6.5).
-   Profile-health suggestions such as adding a photo, completing preferences or verifying.
-   Pending interests approaching expiry.
-   Security checklist and Safety Center link.
-   Delegate access management (2.3).

------------------------------------------------------------------------

## 14. Database Design

The following is a recommended logical database structure. It can be
refined into a physical schema after the user flows and technology stack
are finalized.

### 14.1 Account and profile tables

  ------------------------------------------------------------------------
                           No. Table                 Purpose
  ---------------------------- --------------------- ---------------------
                             1 users                 Login identity,
                                                     email, mobile,
                                                     password hash,
                                                     account status

                             2 personal_details      Personal and
                                                     matrimonial
                                                     information

                             3 education_details     Multiple education
                                                     records

                             4 career_details        Current and previous
                                                     career records

                             5 family_details        Family information

                             6 user_addresses        General and private
                                                     location records

                             7 partner_preferences   Applicant's partner
                                                     requirements

                             8 preference_values     Structured
                                                     multi-value
                                                     preferences, if
                                                     needed

                             9 profile_photos        Photo metadata,
                                                     storage key,
                                                     visibility and status

                            10 user_verifications    Email/mobile
                                                     verification and
                                                     optional verification
                                                     records

                            11 privacy_settings      Profile, photo,
                                                     contact and activity
                                                     visibility

                            12 user_consents         Consent purpose,
                                                     version, timestamp
                                                     and withdrawal
  ------------------------------------------------------------------------

### 14.2 Discovery and interaction tables

  ------------------------------------------------------------------------------
                           No. Table                       Purpose
  ---------------------------- --------------------------- ---------------------
                            13 interest_requests           Sender, recipient,
                                                           status and timestamps

                            14 connections                 Accepted applicant
                                                           connections

                            15 conversations               One-to-one
                                                           conversation metadata

                            16 conversation_participants   Participants and
                                                           conversation
                                                           permissions

                            17 messages                    Message content and
                                                           delivery/read
                                                           metadata

                            18 shortlisted_profiles        Applicant's saved
                                                           profiles

                            19 profile_views               Profile-view history

                            20 saved_searches              Saved filter
                                                           combinations

                            21 blocked_users               Block relationships

                            22 user_reports                Applicant-submitted
                                                           complaints

                            23 notifications               In-app notification
                                                           records

                            24 notification_preferences    Channel and event
                                                           preferences
  ------------------------------------------------------------------------------

### 14.3 Platform and security tables

  ---------------------------------------------------------------------------
                           No. Table                    Purpose
  ---------------------------- ------------------------ ---------------------
                            25 account_sessions         Active and revoked
                                                        sessions

                            26 account_activity         Login and important
                                                        account events

                            27 otp_verifications        OTP purpose, hash,
                                                        expiry and attempt
                                                        count

                            28 reference_categories     Configurable
                                                        education,
                                                        occupation, language
                                                        and other lists

                            29 reference_values         Values belonging to
                                                        reference categories

                            30 data_deletion_requests   Deletion request and
                                                        processing status

                            31 support_requests         User-facing support
                                                        requests and status
  ---------------------------------------------------------------------------

There are no admin_users, admin_roles, admin_permissions, or
admin-dashboard tables in this applicant-only scope. **[v1.1]** Internal trust-and-safety work uses the dedicated moderation tables below and a separate, network-restricted service role. It is not an applicant-facing admin portal.

### 14.3a Additional tables [v1.1]

| # | Table | Purpose |
|---|---|---|
| 32 | `profile_delegates` | Family or guardian delegate access, scope, owner consent and revocation |
| 33 | `hidden_from_rules` | Owner-defined "hide my profile from" rules (user, city, employer) |
| 34 | `photo_access_requests` | Private-gallery access requests and decisions |
| 35 | `contact_share_requests` | Per-field contact-sharing consent, expiry and revocation |
| 36 | `profile_horoscope_details` | Optional birth time and place, encrypted, for a later module |
| 37 | `photo_hashes` | Perceptual hash per photo and similarity flags |
| 38 | `moderation_flags` | Automated risk and content flags |
| 39 | `moderation_actions` | Internal enforcement actions with actor, reason and timestamps (append-only) |
| 40 | `report_status_history` | Status changes for each report, supporting honest status display |
| 41 | `user_risk_scores` | Versioned risk score and contributing features |
| 42 | `entitlements` | Per-user limits and plan data, forward-compatible with premium plans |
| 43 | `profile_outcomes` | Engaged or married status and success-story consent |
| 44 | `consent_records` | Versioned consent for notices, channels and sensitive fields |

`user_verifications` gains: `level`, `method`, `result`, `vendor_ref`, `verified_at`, `expires_at`. `interests` gains: `expires_at`, `note`, `cooldown_until`.

### 14.4 Key relationships

-   One user has one personal-details record.
-   One user can have multiple education records.
-   One user can have multiple career records.
-   One user can have multiple photographs.
-   One user has partner preferences.
-   One user can send many interest requests.
-   One user can receive many interest requests.
-   An accepted interest can create one connection.
-   A connection can have one conversation.
-   A conversation has two participants in this one-to-one design.
-   A conversation has many messages.
-   One user can shortlist many other users.
-   One user can block many other users.
-   One user can submit many reports.

### 14.5 Data modelling notes

-   Use UUID or another non-sequential internal primary key.
-   Use a separate, non-sensitive Matrimony ID for display.
-   Add foreign keys and suitable unique constraints.
-   Index frequently filtered fields such as account status, gender,
    age/DOB, location, marital status, and preference fields.
-   Avoid storing comma-separated lists for multi-select preferences;
    use relation tables or PostgreSQL arrays/JSONB only where
    appropriate.
-   Store timestamps in UTC and display them in the applicant's local
    timezone.
-   Store image files in object storage, not directly as large database
    blobs.
-   Store only the storage key and metadata in `profile_photos`.
-   Store password hashes, never passwords.
-   Protect OTP records and avoid logging OTP values.
-   Define retention rules for messages, reports, logs, and deleted
    accounts.

### 14.6 Additional modelling notes [v1.1]

-   Partial indexes on published and active profiles to keep search fast.
-   Store connections with a canonical pair ordering (`user_a < user_b`) and a unique constraint to prevent duplicates.
-   Column-level encryption for birth time, family names and other sensitive fields.
-   Soft delete plus a scheduled purge job that follows the retention policy.
-   Keep PII out of analytics. Use pseudonymous IDs for event data.
-   Keep moderation and audit logs append-only.
-   Build a dedicated `search_profiles` read model (materialised view or table) with only fields that may appear in search, so private fields cannot leak through a search query.
-   Evaluate PostgreSQL row-level security for tenant-style protection of private rows.

------------------------------------------------------------------------

## 15. Suggested API Modules

Example REST API structure. Exact routes and payloads should be
finalized during implementation.

### Authentication

-   `POST /api/auth/register`
-   `POST /api/auth/verify-email`
-   `POST /api/auth/verify-mobile`
-   `POST /api/auth/login`
-   `POST /api/auth/logout`
-   `POST /api/auth/forgot-password`
-   `POST /api/auth/reset-password`
-   `GET /api/auth/sessions`
-   `DELETE /api/auth/sessions/:sessionId`

### Applicant profile

-   `GET /api/profile/me`
-   `PUT /api/profile/me`
-   `GET /api/profiles/:matrimonyId`
-   `PATCH /api/profile/section/:section`
-   `GET /api/profile/completion`
-   `POST /api/profile/publish`
-   `POST /api/profile/pause`

### Education and career

-   `GET /api/profile/education`
-   `POST /api/profile/education`
-   `PUT /api/profile/education/:id`
-   `DELETE /api/profile/education/:id`
-   `GET /api/profile/career`
-   `POST /api/profile/career`
-   `PUT /api/profile/career/:id`
-   `DELETE /api/profile/career/:id`

### Photos

-   `POST /api/photos/upload-url`
-   `POST /api/photos`
-   `GET /api/photos/me`
-   `PATCH /api/photos/:id`
-   `DELETE /api/photos/:id`

### Partner preferences

-   `GET /api/preferences`
-   `PUT /api/preferences`
-   `GET /api/preferences/options`

### Search and recommendations

-   `GET /api/search/profiles`
-   `GET /api/matches/recommended`
-   `POST /api/searches`
-   `GET /api/searches`
-   `DELETE /api/searches/:id`

### Shortlist and views

-   `POST /api/shortlists/:profileId`
-   `DELETE /api/shortlists/:profileId`
-   `GET /api/shortlists`
-   `GET /api/profile-views`

### Interest and connections

-   `POST /api/interests`
-   `GET /api/interests/received`
-   `GET /api/interests/sent`
-   `PATCH /api/interests/:id/accept`
-   `PATCH /api/interests/:id/reject`
-   `PATCH /api/interests/:id/withdraw`
-   `GET /api/connections`
-   `DELETE /api/connections/:id`

### Messaging

-   `GET /api/conversations`
-   `GET /api/conversations/:id/messages`
-   `POST /api/conversations/:id/messages`
-   `PATCH /api/conversations/:id/read`
-   `POST /api/conversations/:id/report`

### Blocking and reporting

-   `POST /api/blocks/:userId`
-   `DELETE /api/blocks/:userId`
-   `GET /api/blocks`
-   `POST /api/reports`
-   `GET /api/reports/me`

### Privacy and account

-   `GET /api/settings/privacy`
-   `PUT /api/settings/privacy`
-   `GET /api/settings/notifications`
-   `PUT /api/settings/notifications`
-   `POST /api/account/deactivate`
-   `POST /api/account/deletion-request`
-   `GET /api/account/data-export`

### 15.x Additional API groups [v1.1]

**Authentication and security**

-   `POST /api/auth/login-otp/request` and `POST /api/auth/login-otp/verify`
-   `POST /api/auth/2fa/enable` and `DELETE /api/auth/2fa`
-   `GET /api/auth/devices` and `DELETE /api/auth/devices/:id`

**Verification**

-   `POST /api/verification/photo/start`
-   `POST /api/verification/id/start`
-   `GET /api/verification/status`
-   `POST /api/verification/callback` (signed vendor webhook)

**Family delegates**

-   `POST /api/delegates/invite`
-   `POST /api/delegates/:id/consent`
-   `GET /api/delegates`
-   `DELETE /api/delegates/:id`

**Photo access and contact sharing**

-   `POST /api/photo-access/:profileId`
-   `GET /api/photo-access/received`
-   `PATCH /api/photo-access/:id/approve` and `PATCH /api/photo-access/:id/deny`
-   `POST /api/connections/:id/contact-requests`
-   `PATCH /api/contact-requests/:id/approve`, `/deny` and `/revoke`

**Privacy and discovery**

-   `GET`, `POST`, `DELETE /api/settings/hidden-from`
-   `GET /api/matches/daily` and `GET /api/matches/mutual`
-   `POST /api/feedback/not-interested`
-   `GET /api/search/by-id/:matrimonyId`
-   `GET /api/interests/limits`

**Reports, safety and account**

-   `GET /api/reports/:id/status` and `POST /api/reports/:id/appeal`
-   `GET /api/safety/center`
-   `POST /api/account/mark-matched` and `POST /api/account/reactivate`
-   `GET /api/consents` and `POST /api/consents/withdraw`

**Internal.** Moderation endpoints are deployed as a separate service, restricted by network and credentials, and are not part of the applicant API.

Every endpoint must authenticate the applicant and authorize access to
the requested resource. IDs supplied by the browser must never be
treated as proof of permission.

------------------------------------------------------------------------

## 16. Business Rules and Validation

1.  An applicant cannot access another applicant's private information
    without authorization.
2.  Only eligible adult accounts can register and publish matrimonial
    profiles.
3.  An applicant cannot express interest in their own profile.
4.  An applicant cannot send duplicate active interest requests to the
    same recipient.
5.  Only an accepted connection permits in-app messaging.
6.  Pending, rejected, withdrawn, and expired requests do not permit
    messaging.
7.  Blocking either participant disables communication and new
    interaction.
8.  A hidden or paused profile must not appear in ordinary search or
    recommendations.
9.  Contact details remain private by default.
10. Accepting an interest request does not automatically disclose phone
    or email.
11. Applicants can edit their own profile, but cannot edit another
    applicant's profile.
12. Profile visibility settings must be enforced on the server.
13. All important state changes must have timestamps.
14. Sensitive actions should require re-authentication where
    appropriate.
15. Payment features are not included in this version.
16. Verification badges must reflect a real verification event, not
    simply successful registration.
17. Report submission must not be represented as completed
    investigation.
18. Deletion and retention must follow the published policy and
    applicable law.
19.  Verification badges must reflect a real verification event and must state exactly what was verified.
20. Pending interest requests expire after the configured period (default 30 days) and follow the cooldown and daily-limit rules in 8.6.
21. Reciprocal matching must never disclose another user's preferences or which criterion excluded a profile.
22. Contact details are revealed only through the per-field consent flow in 8.10.
23. Phone numbers, emails, UPI IDs, handles and links are masked in profile free text and in early chat messages.
24. A profile created by a relative stays unpublished until the adult owner confirms it.
25. Delegates cannot change credentials, export data or delete the account without the owner's OTP.
26. Automated enforcement actions must be logged, reviewable and appealable.
27. Reports must always be routed to a handler. A report status of Action taken may be shown only when action occurred.
28. Users under the configured legal marriage age cannot send or receive interest requests (see 2.4).
29. Dowry demands and expectations are prohibited in all free text.
30. New and unverified accounts have lower search, view and interest limits than verified accounts.
31. A single profile may receive no more than the configured number of new interests per day.
32. Profiles inactive beyond the configured period are hidden until the user returns.
33. Aadhaar numbers and identity document images are never stored.

------------------------------------------------------------------------

## 17. Security and Privacy Requirements

### 17.1 Authentication and authorization

-   Use secure password hashing such as Argon2id.
-   Use secure, HttpOnly, SameSite cookies for browser sessions where
    suitable.
-   Use CSRF protection where cookie-based authentication requires it.
-   Apply rate limiting and login-abuse protection.
-   Validate and authorize every API request.
-   Prevent insecure direct object reference (IDOR) vulnerabilities.
-   Revoke sessions after password changes and account deletion where
    appropriate.

### 17.2 Data protection

-   Use HTTPS.
-   Encrypt sensitive data in transit and at rest.
-   Keep database credentials and API keys in environment secrets.
-   Never commit secrets to source control.
-   Restrict access to personal information by purpose.
-   Avoid collecting unnecessary sensitive information.
-   Keep production and development data separate.
-   Use synthetic data for development and demonstrations.

### 17.3 Photo and file security

-   Validate file type using content inspection, not only file
    extension.
-   Limit file size and dimensions.
-   Strip EXIF metadata, especially GPS.
-   Use private storage.
-   Generate short-lived authorized access URLs.
-   Prevent executable uploads.
-   Consider malware scanning where appropriate.

### 17.4 Application security

-   Validate and sanitize user input.
-   Use parameterized database queries or a safe ORM.
-   Protect against XSS, SQL injection, CSRF, SSRF, and broken access
    control.
-   Apply secure CORS configuration.
-   Add request-size limits.
-   Avoid exposing stack traces or internal errors.
-   Maintain dependency updates and security testing.

### 17.5 Privacy by design

-   Explain why information is collected.
-   Make optional fields genuinely optional.
-   Provide clear consent and withdrawal mechanisms.
-   Provide access, correction, and deletion workflows as applicable.
-   Set data-retention periods.
-   Do not expose full address, phone, email, identity documents, or
    precise location by default.
-   Do not sell personal data or use it for unrelated purposes without a
    valid legal basis and appropriate transparency.

### 17.6 Anti-abuse and fraud controls [v1.1]

-   Rate limiting and graduated limits (5.6), bot protection and device fingerprinting for abuse detection, balanced against privacy.
-   Duplicate-photo detection (Step 7), scam-pattern detection in chat (9.5) and a versioned risk score.
-   Velocity checks on registrations, OTP requests and interest sending.
-   Block disposable emails and review virtual numbers.
-   Account-takeover protection: new-device alerts, optional second factor, recovery cooling-off.

### 17.7 Operations and resilience [v1.1]

-   Point-in-time database backups with tested restores. Targets: RPO 15 minutes, RTO 4 hours (adjust after cost review).
-   Monitoring and alerting with logs that contain no OTPs, tokens or message bodies.
-   CDN and WAF in front of the application, with DDoS protection.
-   Security headers including CSP, dependency vulnerability scanning and a penetration test before public launch.
-   Secret rotation and vendor data-processing agreements for every third-party processor.
-   Incident response runbook, including breach notification to the Data Protection Board and affected users under the DPDP Act, and any applicable CERT-In reporting duties (confirm current requirements with counsel).
-   Consider data residency in an India region.

------------------------------------------------------------------------

## 18. Indian Legal and Compliance Considerations

The product is intended for use in India. Before public launch, obtain
qualified legal and security review.

Consider, as applicable:

-   Digital Personal Data Protection Act, 2023.
-   Digital Personal Data Protection Rules, 2025 and applicable
    commencement notifications.
-   Information Technology Act and applicable rules.
-   Applicable cybersecurity directions and incident-reporting
    requirements.
-   Applicable Indian marriage-age and personal-law requirements.
-   Consumer protection and e-commerce requirements if paid services are
    introduced.
-   Payment and tax requirements if subscriptions are introduced.

Important product controls:

1.  Restrict registration to people aged 18 or older.
2.  Do not create profiles for minors.
3.  Explain that account eligibility is not a guarantee of legal
    eligibility to marry.
4.  Collect only information necessary for the stated purpose.
5.  Provide a clear privacy notice.
6.  Record consent and notice versions where required.
7.  Provide grievance/support contact details.
8.  Define breach response and incident handling.
9.  Define retention and deletion policies.
10. Do not make identity-verification claims unless a real process
    supports them.

### 18.1 Additional legal and compliance items [v1.1]

Confirm each item with qualified counsel before launch.

1.  **Grievance officer:** designate and publish one, with acknowledgement and resolution timelines (10.5).
2.  **Dowry Prohibition Act, 1961:** prohibit dowry demands in free text and moderate accordingly (4.5).
3.  **Aadhaar and ID data:** use only permitted, consent-based routes such as DigiLocker. Never store Aadhaar numbers or document images.
4.  **TRAI DLT:** register SMS sender IDs and templates before sending SMS in India.
5.  **WhatsApp Business policy:** explicit opt-in and approved templates.
6.  **DPDP Act and Rules:** notices in clear language with major regional languages offered, a consent record per purpose, a grievance mechanism, breach notification and rights handling. Assess whether growth could classify the platform as a Significant Data Fiduciary.
7.  **Cross-border transfers:** document where data is processed and which vendors receive it.
8.  **Marriage-age policy:** implement the decision in 2.4.
9.  **Intermediary obligations:** takedown, report handling and law-enforcement request procedures.
10. **Dark patterns:** avoid manipulative design in consent, subscriptions and cancellation flows when monetisation is added.

------------------------------------------------------------------------

## 19. Recommended Technology Stack

One practical implementation option:

  -----------------------------------------------------------------------
  Layer                               Recommended technology
  ----------------------------------- -----------------------------------
  Frontend                            React.js + TypeScript

  Styling                             Tailwind CSS

  Backend                             Node.js + Express.js

  Database                            PostgreSQL

  ORM                                 Prisma

  Authentication                      Secure server sessions or carefully
                                      implemented token authentication

  Password hashing                    Argon2id

  Real-time messaging                 Socket.IO

  Photo storage                       Private S3-compatible storage or
                                      Cloudinary with access controls

  Email                               Resend or Nodemailer with an email
                                      provider

  SMS OTP                             Reputable SMS provider

  API testing                         Postman

  Version control                     Git and GitHub

  Deployment                          Vercel for frontend; managed
                                      backend/database hosting or AWS
  -----------------------------------------------------------------------

Use one backend framework in the initial version. Do not introduce
multiple backend frameworks without a clear requirement.

### 19.1 v1.1 component additions [v1.1]

Names are examples, not mandates.

| Need | Suggested approach |
|---|---|
| Cache and background jobs | Redis with BullMQ for notifications, image processing, expiry, retention and moderation jobs |
| Real-time scale-out | Socket.IO Redis adapter |
| Search | PostgreSQL full-text and trigram at MVP; OpenSearch or Meilisearch when volume demands |
| Image processing | `sharp` for resizing and hashing |
| Image moderation | Managed explicit-content API or a self-hosted classifier |
| Perceptual hashing | pHash or dHash library on upload |
| Liveness and KYC | Licensed vendor with DigiLocker-based ID verification |
| Bot protection | Cloudflare Turnstile or hCaptcha |
| CDN and WAF | Cloudflare or equivalent |
| Observability | Sentry and OpenTelemetry with a metrics dashboard |
| Feature flags and config | Flag service for limits, thresholds and rollouts |
| Internationalisation | i18next with Unicode-safe fields |
| WhatsApp and SMS | Official WhatsApp Cloud API via a provider; DLT-registered SMS provider |
| Testing | Vitest or Jest, Playwright, k6 for load |
| Security scanning | Semgrep and OWASP ZAP in CI |

------------------------------------------------------------------------

## 20. Suggested Project Folder Structure

Example for React, Express, Prisma, and PostgreSQL:

``` text
matrimonial-portal/
├── client/
│   ├── public/
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── layouts/
│       ├── pages/
│       │   ├── auth/
│       │   ├── dashboard/
│       │   ├── profile/
│       │   ├── search/
│       │   ├── matches/
│       │   ├── interests/
│       │   ├── messages/
│       │   └── settings/
│       ├── hooks/
│       ├── services/
│       ├── context/
│       ├── types/
│       └── utils/
│
├── server/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── modules/
│       │   ├── auth/
│       │   ├── profile/
│       │   ├── education/
│       │   ├── career/
│       │   ├── family/
│       │   ├── preferences/
│       │   ├── photos/
│       │   ├── search/
│       │   ├── matches/
│       │   ├── interests/
│       │   ├── connections/
│       │   ├── messages/
│       │   ├── shortlist/
│       │   ├── notifications/
│       │   ├── blocks/
│       │   ├── reports/
│       │   └── settings/
│       ├── services/
│       ├── utils/
│       ├── app.ts
│       └── server.ts
│
├── docs/
│   ├── PRD.md
│   ├── API.md
│   └── DATABASE.md
├── .env.example
├── .gitignore
└── README.md
```

Never commit `.env` files, credentials, real applicant data, OTPs, or
private uploads.

### 20.1 Additional modules [v1.1]

```text
server/src/modules/
├── verification/        # photo and ID verification, vendor adapters
├── delegates/           # family-managed profiles and consent
├── photo-access/        # private gallery requests
├── contact-sharing/     # per-field contact consent
├── risk/                # risk scoring and flags
├── jobs/                # BullMQ workers: expiry, retention, scans, digests
└── i18n/                # locale resources and helpers

internal-tools/          # separate, restricted trust-and-safety service
client/src/i18n/         # translation files
```

------------------------------------------------------------------------

## 21. Development Roadmap

Build the platform incrementally. The order below prioritizes a usable
and testable core product.

### Phase 1: Foundation and authentication

-   Create frontend and backend projects.
-   Configure PostgreSQL.
-   Create initial database schema.
-   Implement registration and login.
-   Implement email and mobile verification.
-   Implement password reset and secure sessions.
-   Add applicant-only route protection.

### Phase 2: Profile creation

-   Build multi-step onboarding.
-   Implement personal details.
-   Implement education and career.
-   Implement family information.
-   Implement location.
-   Implement partner preferences.
-   Implement photo uploads.
-   Add draft, preview, and publish.

### Phase 3: Search and discovery

-   Implement profile search.
-   Add filters and sorting.
-   Enforce visibility and privacy rules.
-   Implement pagination.
-   Add saved searches.
-   Add recently viewed profiles.

### Phase 4: Matching

-   Implement eligibility filtering.
-   Implement configurable preference scoring.
-   Add recommended profiles.
-   Explain match criteria.
-   Add shortlist functionality.

### Phase 5: Interest and connections

-   Implement send-interest flow.
-   Implement accept/reject/withdraw.
-   Add connection records.
-   Add duplicate-request protection.
-   Add block-aware connection rules.
-   Test simultaneous requests and acceptance.

### Phase 6: Messaging and notifications

-   Implement one-to-one conversations.
-   Enforce accepted-connection checks on every message.
-   Add unread counts and notifications.
-   Add report and block controls in chat.
-   Add notification preferences.

### Phase 7: Privacy and account lifecycle

-   Implement profile visibility.
-   Implement contact and photo privacy.
-   Implement session management.
-   Implement data export.
-   Implement deactivation.
-   Implement deletion requests and retention handling.
-   Implement consent management.

### Phase 8: Testing and deployment

-   Unit tests.
-   API integration tests.
-   Authorization and privacy tests.
-   Search and matching tests.
-   Messaging permission tests.
-   Responsive UI tests.
-   Performance tests.
-   Security review.
-   Production deployment and monitoring.

### 21.1 v1.1 additions mapped to phases [v1.1]

| Phase | Additions |
|---|---|
| Authentication and onboarding | OTP login, optional 2FA, new-device alerts, bot protection |
| Profile management | Additional fields, content rules, employer and income privacy |
| Photos | Automated moderation, duplicate detection, photo-access requests |
| Search and matching | Extra filters, anti-scraping, reciprocal matching, daily recommendations |
| Interests and chat | Expiry and limits, notes, first-message control, contact sharing, chat guardrails |
| Safety and operations | Verification tiers, moderation toolset, enforcement thresholds, grievance process, Safety Center |
| Pre-launch | Penetration test, load test, legal review, backup restore drill |
| Post-launch | WhatsApp, regional languages, horoscope module, masked calling, premium entitlements |

------------------------------------------------------------------------

## 22. Testing Checklist

### Registration and login

-   [ ] Duplicate email is rejected.
-   [ ] Duplicate mobile number is rejected.
-   [ ] Invalid email and mobile formats are rejected.
-   [ ] Under-18 registration is rejected.
-   [ ] Incorrect OTP is rejected.
-   [ ] Expired OTP is rejected.
-   [ ] OTP cannot be reused.
-   [ ] Password is stored only as a hash.
-   [ ] Password reset does not disclose account existence.

### Profile

-   [ ] Applicant can create and edit their own profile.
-   [ ] Applicant cannot edit another profile.
-   [ ] Draft profiles are not publicly searchable.
-   [ ] Hidden profiles do not appear in search.
-   [ ] Optional fields can remain empty.
-   [ ] Private photos require authorization.
-   [ ] Image GPS metadata is removed.

### Search and matching

-   [ ] Multiple filters work together.
-   [ ] Age and height ranges are validated.
-   [ ] Blocked profiles are excluded.
-   [ ] Hidden profiles are excluded.
-   [ ] Private fields are not returned by search APIs.
-   [ ] Match scores use only configured, disclosed preferences.

### Interest and messaging

-   [ ] Applicant can send an interest request.
-   [ ] Duplicate active requests are prevented.
-   [ ] Recipient can accept or reject.
-   [ ] Sender can withdraw a pending request.
-   [ ] Pending requests cannot message.
-   [ ] Rejected requests cannot message.
-   [ ] Accepted connections can message.
-   [ ] Blocking immediately prevents messaging.
-   [ ] Non-participants cannot read a conversation.
-   [ ] A disconnected applicant cannot send new messages.

### Privacy and account

-   [ ] Contact details are private by default.
-   [ ] Profile visibility settings are enforced by the backend.
-   [ ] Applicant can deactivate their account.
-   [ ] Applicant can request deletion.
-   [ ] Revoked sessions cannot be reused.
-   [ ] Consent changes are recorded appropriately.
-   [ ] Data export is restricted to the authenticated owner.

### 22.1 Additional test checklist [v1.1]

-   **Verification:** badge text matches the verified attribute; re-verification after mobile change; appeal path.
-   **Delegates:** unpublished until owner consent; scope enforcement; revocation ends sessions; labelling of delegate actions.
-   **Reciprocal matching:** hidden preferences never leak; mutual labels correct.
-   **Interest limits:** expiry job, cooldowns, daily caps, pause setting, concurrent requests.
-   **Contact sharing:** per-field reveal, revocation, no reveal on accept.
-   **Chat guardrails:** masking, unreplied cap, scam warnings, first-message control.
-   **Anti-scraping:** rate limits, pagination depth, enumeration attempts on Matrimony IDs.
-   **Moderation:** report routing, thresholds, audit logs, appeal, honest status display.
-   **Photos:** explicit-content rejection, duplicate detection, signed URL expiry.
-   **Notifications:** channel opt-in, DLT templates, quiet hours, no sensitive previews.
-   **Accessibility:** keyboard, screen reader and contrast tests against WCAG 2.2 AA.
-   **Load and resilience:** search and chat load tests; backup restore drill.

------------------------------------------------------------------------

## 23. Minimum Viable Product (MVP)

To complete a working first version without making the project too
large, implement these features first.

### Must-have MVP features

1.  Applicant registration and login.
2.  Email/mobile verification.
3.  Multi-step profile creation.
4.  Profile editing.
5.  Photo upload.
6.  Partner preferences.
7.  Search and filters.
8.  Basic recommended matches.
9.  Shortlist.
10. Send interest.
11. Accept/reject interest.
12. Connection creation.
13. In-app text messaging after acceptance.
14. Block applicant.
15. Report applicant.
16. Privacy settings.
17. Deactivate and delete account workflows.

### Later enhancements

-   Premium memberships.
-   Payment gateway.
-   Voice/video calls.
-   Horoscope matching.
-   Assisted matchmaking.
-   Mobile application.
-   Advanced recommendation algorithms.
-   Optional multilingual interface.

### 23.1 MVP scope changes in v1.1 [v1.1]

The MVP is split into two gates so the first release stays achievable and safe.

**MVP (internal pilot)**

-   All v1.0 must-have features that remain, plus:
-   Contact verification badge (level 1) and mobile OTP login.
-   Interest expiry, cooldowns and daily limits.
-   Chat guardrails: masking of contact details and unreplied-message cap.
-   Basic anti-scraping limits.
-   Automated photo checks.
-   Report routing to a minimal internal tool and a published grievance contact.

**MVP+ (public-beta gate)**

-   Photo verification (level 2) and the "Verified only" filter.
-   Reciprocal matching and daily recommendations.
-   Photo-access requests and hide-from-specific-people.
-   Contact-sharing flow.
-   View-only family delegate access with owner consent.
-   Enforcement thresholds, appeals and honest report status.
-   Safety Center.

**Deferred from the MVP**

-   Saved searches, recently viewed, read receipts and typing indicators.
-   Profile-view notifications and "who viewed me" lists.
-   WhatsApp notifications.
-   Horoscope module, ID verification (level 3), regional-language UI.
-   Success stories, masked calling, video or voice, premium plans.

------------------------------------------------------------------------

## 24. Final Product Workflow

``` text
Applicant visits website
        |
        v
Creates account
        |
        v
Verifies email and mobile
        |
        v
Completes matrimonial profile
        |
        v
Sets partner preferences
        |
        v
Publishes profile
        |
        v
Searches or receives recommendations
        |
        v
Views another applicant's profile
        |
        v
Sends interest request
        |
        v
Recipient receives notification
        |
        +-----------------------------+
        |                             |
        v                             v
     Rejects                        Accepts
        |                             |
        v                             v
   No connection                 Connection created
   No messaging                       |
                                      v
                               In-app chat enabled
                                      |
                                      v
                              Applicants communicate
                                      |
                                      v
                         Disconnect or continue connection
```

### 24.1 Updated workflow with trust checkpoints [v1.1]

```text
Register -> verify email and mobile (level 1)
        -> build profile (own or family-assisted, owner consent)
        -> upload photos (automated checks)
        -> publish (optional photo verification, level 2)
        -> daily matches / search (limits by verification level)
        -> send interest (optional note, daily limit)
        -> recipient accepts, declines or lets it expire
        -> chat (guardrails, masking, first-message control)
        -> request contact sharing (per-field consent)
        -> meet safely (Safety Center guidance)
        -> mark engaged or married (hide profile)

Safety loop at every step: report or block -> automated triage
        -> internal review -> action -> appeal -> honest status
```

------------------------------------------------------------------------

## 25. Final Product Definition

The proposed product is an **applicant-only, privacy-first matrimonial
matchmaking platform**.

Its central user journey is:

**Register → Verify → Create Profile → Set Preferences → Search →
Discover Matches → Express Interest → Receive Acceptance →
Communicate.**

The platform must enforce mutual permission at the backend: no direct
messaging is available before the recipient accepts an interest request.

The first release should focus on registration, profile management,
search, interest requests, accepted connections, messaging, blocking,
reporting, and privacy. Paid services and advanced features can be added
after the core experience is reliable.

------------------------------------------------------------------------

## 26. Non-Functional Requirements [v1.1]

| Area | Requirement |
|---|---|
| Accessibility | WCAG 2.2 AA for core flows, including keyboard use, screen readers and contrast |
| Performance | LCP under 2.5 s on a mid-range Android phone over 4G; p95 API latency under 500 ms for search and profile reads (targets to be refined after load tests) |
| Availability | 99.5% at launch, with planned improvement |
| Scalability assumption | Design for roughly 100,000 profiles and 10,000 daily active users in year one, with a path to scale |
| Mobile and bandwidth | Mobile-first responsive design, PWA-capable, light pages and compressed images for low bandwidth |
| Internationalisation | English at launch; i18n-ready for Hindi, Bengali and other languages; Unicode-safe names and transliteration-friendly search |
| Browser support | Current and previous major versions of Chrome, Safari, Firefox and Edge |
| SEO | Marketing pages are indexable. Profile pages are never indexable (`noindex`, `X-Robots-Tag`, no sitemaps) |
| Analytics privacy | No third-party trackers on authenticated pages; pseudonymous events; cookie consent where required |
| Backups and recovery | RPO 15 minutes, RTO 4 hours (17.7) |
| Observability | Metrics, tracing and alerting without PII in logs |
| Configurability | Limits, thresholds and expiry values controlled by configuration or feature flags |
| Data residency | Prefer an India region; document any cross-border processing |

------------------------------------------------------------------------

## 27. Sustainability and Monetisation Readiness [v1.1]

Incumbents earn most of their revenue from paid memberships that gate contact and communication. This product offers free communication after mutual consent, so it needs a plan for covering costs such as SMS and WhatsApp, KYC and liveness vendors, storage, image moderation and human review.

**Design implications now**

-   Keep an `entitlements` table and read all limits from configuration, so plans can be introduced without a rewrite.
-   Never hard-code limits in application code.
-   Record usage events needed for future pricing decisions, without storing unnecessary PII.
-   Keep core safety features free.
-   Control cost with graduated limits, OTP throttling and verification tiers.

**Possible later options (out of scope)**

-   Premium visibility or convenience features.
-   Optional paid assisted services.
-   Partner services for wedding planning, subject to privacy review.

------------------------------------------------------------------------

## 28. Open Product and Legal Decisions [v1.1]

| Decision | Options | Recommendation |
|---|---|---|
| Marriage-age policy | A, B or C in 2.4 | B, subject to legal review |
| Verification vendor and launch levels | Level 1 only, 1 and 2, or 1 to 3 | Level 1 at MVP, level 2 before public beta |
| Moderation staffing | In-house, outsourced, hybrid | Founder on-call at pilot, outsourced reviewers at beta |
| Interest expiry and cooldowns | Defaults in 8.6 | Start with defaults and tune from data |
| Decline notification default | Neutral notice or quiet | Neutral notice, quiet as an option |
| Delegate messaging | Off, on with label | Off by default |
| Launch focus | One community or city cluster, or broad | Focused launch to build liquidity |
| Launch languages | English only or add Hindi and Bengali | English first, i18n-ready |
| WhatsApp at launch | Launch or defer | Defer until after MVP |
| Reciprocal filtering transparency | Silent or explained in UI | Explain in preferences |
| Retention periods | Messages, reports, logs | Set with counsel |
| Photo required to publish | Required or optional | Recommended required, with a clear reason shown |
| Grievance officer | Name and process | Designate before pilot |

------------------------------------------------------------------------

## 29. Appendix A: Review Findings Traceability [v1.1]

| Priority | Finding | Addressed in |
|---|---|---|
| P0 | Reports had no handler | 10.3 to 10.5, 23.1 |
| P0 | No real verification | 4.4 |
| P0 | Scraping and ID enumeration risk | 5.6, 17.6 |
| P0 | Interest expiry undefined | 8.6 |
| P0 | Marriage-age handling | 2.4, 28 |
| P0 | No automated photo moderation | Step 7 additions |
| P0 | Chat fraud and contact leakage | 9.5 |
| P1 | Family involvement | 2.3 |
| P1 | Contact sharing flow | 8.10 |
| P1 | First-message and women-first controls | 8.9 |
| P1 | Two-way matching and daily recommendations | 6.4 to 6.6 |
| P1 | Interest note and response options | 8.7, 8.8 |
| P1 | Regional language readiness | 26 |
| P1 | Discovery filters | 5.5 |
| P1 | Missing profile fields | Step 2 and Step 6 additions |
| P1 | Photo-access requests | 12.7 |
| P1 | Hide from specific people | 12.6 |
| P1 | OTP login and 2FA | Step 1, 12.9 |
| P1 | WhatsApp and DLT | 11.3, 18.1 |
| P1 | Background jobs and scaling | 19.1 |
| P1 | Non-functional requirements and KPIs | 26, 1.4 |
| P1 | Dowry and content rules | 4.5, 18.1 |
| P2 | Horoscope-ready fields | Step 2 additions |
| P2 | MVP trimming | 23.1 |
| P2 | Monetisation readiness | 27 |
| P2 | Inactivity and "found my match" | 12.10, 12.11 |

------------------------------------------------------------------------

## 30. Appendix B: Competitive Feature Comparison (Detail) [v1.1]

Source note: public app-store listings and review sites viewed in November 2026. Not exhaustive. Feature availability varies by plan and changes frequently, so verify before external use.

| Product | Observations relevant to this spec |
|---|---|
| BharatMatrimony | Advanced filters (for example community, occupation, mother tongue), in-app chat, phone and video options, privacy controls and masked calling, interest-based matchmaking, community-focused portals |
| Jeevansathi | Community and location matching across regional communities; positions marriage as involving families and communities; in-app purchases |
| Shaadi.com | Traditional approach to finding a spouse with attention to cultural and family values and location-based matches |
| Aisle | Women can message first, anonymous matches, ice-breakers, deal-breaker filters, serious-intent dating focus |

**Takeaways applied in v1.1**

-   Match incumbents on verification, privacy tools and family involvement.
-   Adopt Aisle-style first-message control and deal-breaker filters.
-   Keep the free, consent-based communication model as the differentiator.
-   Plan for horoscope, regional language and assisted services as later work.

------------------------------------------------------------------------

**End of document.**
