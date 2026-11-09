# Applicant-Only Online Matrimonial Portal

## Product Requirements Document (PRD) and Functional Specification

**Document version:** 1.0\
**Date:** 4 November 2026\
**Scope:** Applicant-facing matrimonial platform only\
**Status:** Initial product specification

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
-   Admin moderation console.
-   Paid memberships, payment processing, and refunds.
-   Human-assisted matchmaking.
-   Voice/video calling.
-   Horoscope matching, unless added as a later optional module.

The platform may still use automated validation, automated
abuse-prevention controls, and a user-facing report process. These do
not require an admin portal in this specification.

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
admin-dashboard tables in this applicant-only scope.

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

**End of document.**
