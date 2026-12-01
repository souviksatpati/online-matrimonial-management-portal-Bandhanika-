# ORIGINAL BRIEF
## Online Matrimonial Management Portal

**Document type:** Original project brief  
**Project:** Online Matrimonial Management Portal  
**Purpose:** Preserve the initial project idea and the broad requirements discussed with ChatGPT. This document is the source brief from which the detailed PRD and implementation prompts can be developed.

---

## 1. Project Overview

Build a responsive, secure, user-friendly online matrimonial management portal where people can create matrimonial profiles, discover compatible matches, express interest, and communicate after mutual acceptance.

The platform should support profiles created by the bride, groom, or a parent/family member acting on their behalf. It should also provide an administrator portal for managing users, profiles, reports, verification, subscriptions, and platform content.

The system should be designed as a real-world web application, not merely a static website or UI demo. Its forms, search, matching, messaging, permissions, and administrative actions should connect to a working backend and database.

## 2. Main Objectives

1. Allow users or family members to register and create matrimonial profiles.
2. Collect the information needed to understand a person's background and partner preferences.
3. Help users discover relevant profiles through search filters and match recommendations.
4. Allow users to send, receive, accept, or decline interest requests.
5. Enable private communication when the relevant connection rules are satisfied.
6. Protect personal information, photos, and contact details through privacy controls.
7. Provide verification, reporting, and blocking features to improve trust and safety.
8. Allow administrators to manage users, profiles, complaints, subscriptions, and platform settings.
9. Support free and paid membership plans, including payment processing where enabled.
10. Work properly on desktop, tablet, and mobile devices.

## 3. User Roles

### 3.1 Bride / Groom
A person looking for a life partner. They can register, manage their profile, set partner preferences, search for matches, send and respond to interests, and communicate with accepted connections.

### 3.2 Parent / Family Profile Manager
A parent or family member who creates or manages a profile on behalf of a bride or groom. The system should record who is managing the account and whose matrimonial profile is being represented.

### 3.3 Administrator
An authorized staff member who manages platform operations. Admin permissions should be role-based so that staff members only access the functions they need.

### 3.4 Super Administrator
The highest-privilege administrator who can manage admin accounts, roles, global settings, and sensitive platform-level operations.

## 4. Registration and Account Management

The registration process should be simple and guided.

Expected capabilities:
- Sign up using a supported identifier such as email address or mobile number.
- Verify the account using an OTP or another configured verification method.
- Securely authenticate users and manage sessions.
- Allow users to log in, log out, and recover access to their accounts.
- Allow users to change their password and update account details.
- Record whether the account is managed by the person, a parent, or another family member.
- Provide account deactivation and deletion-request workflows.
- Prevent duplicate or abusive account creation where reasonably possible.

Do not store passwords in plain text. Use a modern password-hashing algorithm and secure authentication practices.

## 5. Matrimonial Profile Information

Use a multi-step profile form with clear sections, validation, save-and-continue support, and a progress indicator.

### 5.1 Basic and Personal Details
Possible fields:
- Profile created for: self, son, daughter, sibling, relative, or another supported relationship.
- Name or display name.
- Gender.
- Date of birth and calculated age.
- Height.
- Marital status.
- Mother tongue.
- Languages known.
- Religion, community, or other cultural details only where the product chooses to collect them.
- Country, state, city, and current residence.
- A short personal introduction.

### 5.2 Education and Career
Possible fields:
- Highest education.
- Degree or qualification.
- College or institution.
- Occupation.
- Employer or work sector, if the user chooses to disclose it.
- Employment status.
- Income range, if collected.
- Work location.

### 5.3 Family Details
Possible fields:
- Family type.
- Family values.
- Family status.
- Father's occupation, where voluntarily provided.
- Mother's occupation, where voluntarily provided.
- Number of siblings.
- Brief family introduction.
- Other family information that the product considers necessary and appropriate.

### 5.4 Lifestyle Details
Possible fields, where appropriate and voluntary:
- Food preference.
- Smoking preference.
- Drinking preference.
- Hobbies and interests.
- Other lifestyle information relevant to partner preferences.

### 5.5 Photos and Documents
Expected capabilities:
- Upload, preview, reorder, and remove profile photos.
- Set a primary profile photo.
- Apply photo visibility settings.
- Support optional verification documents through a secure upload process.
- Restrict access to private images and documents.
- Validate file type and size and scan uploads where suitable.

### 5.6 Partner Preferences
Users should be able to define preferred partner criteria, such as:
- Preferred age range.
- Preferred height range.
- Marital status.
- Education.
- Occupation or career.
- Location.
- Language.
- Religion or community, if those filters are part of the product.
- Lifestyle preferences.
- Other configurable criteria.

Sensitive or culturally specific filters must be handled carefully, transparently, and in accordance with applicable law and product policy.

## 6. Profile Management and Verification

Users should be able to:
- View their profile as other members may see it.
- Edit profile information.
- Save incomplete profile sections and return later.
- Set profile visibility and contact-detail privacy.
- Request profile verification.
- See the status of verification requests.
- Pause, hide, or deactivate their profile.
- Report incorrect information or suspicious profiles.

Suggested profile states:
- Draft / incomplete.
- Pending review.
- Active.
- Hidden / paused.
- Rejected.
- Suspended.
- Deleted or deletion requested.

Administrators should be able to review profiles and verification requests, record decisions, and maintain an audit trail.

## 7. Search and Matchmaking

Provide both manual search and recommended matches.

### 7.1 Search
Users should be able to search using relevant filters, for example:
- Age range.
- Location.
- Education.
- Occupation.
- Marital status.
- Height.
- Language.
- Other profile and preference fields selected for the product.

Search results should support pagination or efficient incremental loading, sorting, and useful empty states.

### 7.2 Recommended Matches
The system should compare a user's partner preferences with other active profiles and generate a compatibility score or match ranking.

The matching process should:
- Use configurable weights for selected criteria.
- Respect hard exclusions or deal-breakers configured by the user.
- Explain match results in understandable terms where possible.
- Avoid presenting a score as a guarantee of relationship compatibility.
- Exclude blocked, suspended, hidden, or otherwise ineligible profiles.

## 8. Interests and Connection Workflow

A user should be able to express interest in another profile.

Expected workflow:
1. User A opens User B's eligible profile.
2. User A sends an interest request.
3. User B receives a notification.
4. User B can accept, decline, or leave the request pending, according to the product rules.
5. If accepted, the system creates an approved connection.
6. Communication features become available according to the connection and privacy rules.
7. Either user may later block or report the other user.

Possible interest statuses:
- Pending.
- Accepted.
- Declined.
- Withdrawn.
- Expired.
- Cancelled.

Prevent duplicate active requests and enforce permissions on every action.

## 9. Private Communication and Chat

Provide private communication between users when the connection rules permit it.

Expected capabilities:
- Conversation list.
- One-to-one text messaging.
- Message timestamps.
- Delivery and read status, if supported.
- Unread-message counts.
- Real-time message delivery.
- Message history stored persistently.
- Optional image or file attachments with strict validation and access controls.
- Block and report actions.
- Appropriate handling of deleted, suspended, or disconnected accounts.

A real-time technology such as Socket.IO may be used for message delivery, while the backend remains responsible for authentication, authorization, validation, and database persistence. A socket connection must never be treated as proof that a user is allowed to access a conversation.

## 10. Notifications

Notify users about important events, such as:
- Successful registration or verification.
- Profile review and verification updates.
- New interest requests.
- Accepted or declined interests.
- New messages.
- Subscription and payment events.
- Security-related account activity.

Notifications may be delivered in the application and, if configured, by email or SMS. Users should have suitable notification preferences.

## 11. User Dashboard

After login, users should see a dashboard containing relevant information, such as:
- Profile completion progress.
- Recommended matches.
- Recently viewed profiles, if enabled.
- Received and sent interests.
- Accepted connections.
- Unread messages.
- Notifications.
- Membership or subscription status.
- Shortcuts to edit profile and partner preferences.

The dashboard should be responsive and should not expose private information to unauthorized users.

## 12. Admin Portal

Provide a separate, protected admin interface.

Suggested modules:
- Admin dashboard with operational summaries.
- User and account management.
- Profile review and moderation.
- Verification-request management.
- Interest or abuse reports, where administrative review is needed.
- Block and complaint review.
- Subscription and payment management.
- Membership-plan configuration.
- Notification and announcement management.
- CMS or static-page management.
- Audit logs.
- Admin role and permission management.
- Platform configuration.

All sensitive admin actions should be authorized on the server and recorded in an audit log.

## 13. Memberships and Payments

The platform may offer free and paid membership plans.

Possible paid features:
- Additional profile views or search capabilities.
- Additional interest requests.
- Premium visibility options.
- Additional communication privileges, subject to safety rules.
- Other configurable benefits.

Requirements:
- Display plan details and prices clearly.
- Store subscription status and validity dates.
- Integrate a payment provider such as Razorpay if selected.
- Verify payment results on the server using the provider's trusted mechanisms.
- Handle successful, failed, pending, cancelled, and refunded payments.
- Do not trust payment status supplied only by the browser.
- Provide transaction history and suitable receipts.

The exact plans, limits, pricing, and payment provider are product decisions to finalize before implementation.

## 14. Privacy, Security, and Trust

Security and privacy are core requirements.

The system should:
- Use HTTPS in production.
- Hash passwords securely.
- Validate and sanitize all inputs on the server.
- Enforce authorization for every protected API and real-time event.
- Protect against common web vulnerabilities, including SQL injection, cross-site scripting, cross-site request forgery where applicable, and insecure direct object references.
- Apply rate limits to login, OTP, search, messaging, and other abuse-prone endpoints.
- Protect private photos, documents, and contact details.
- Provide user-controlled privacy settings.
- Keep sensitive information out of public profile responses.
- Record important security and administrative events.
- Provide block, report, moderation, and account-removal workflows.
- Collect only information needed for the service and explain how it is used.
- Follow applicable privacy, consumer-protection, and data-protection requirements.

## 15. Suggested Technology Direction

The following is a suggested starting stack, not an unchangeable requirement:

- **Frontend:** React.
- **Styling:** Tailwind CSS.
- **Backend:** Node.js with Express.
- **Database:** PostgreSQL.
- **ORM / database access:** Prisma or another well-maintained PostgreSQL-compatible approach.
- **Real-time communication:** Socket.IO.
- **Authentication:** Secure session or token-based authentication with appropriate refresh and revocation controls.
- **Password hashing:** Argon2id or bcrypt with suitable configuration.
- **File storage:** Private object storage or a secure file-storage service.
- **Email / SMS:** A suitable provider selected for the deployment region.
- **Payments:** Razorpay or another supported payment gateway, if paid memberships are enabled.

The implementation should use environment variables for secrets and database credentials. Never commit production secrets to source control.

## 16. Suggested Main Database Areas

The database should be normalized and designed around clear relationships. The following are logical areas; exact table names and columns should be finalized in the PRD and database design.

### Accounts and access
- Users / accounts.
- Roles and permissions.
- Sessions or refresh tokens.
- OTP or verification challenges.

### Matrimonial profiles
- Profiles.
- Personal details.
- Education details.
- Career details.
- Family details.
- Lifestyle details.
- Profile photos and private documents.
- Partner preferences.
- Profile verification records.

### Discovery and connections
- Saved or shortlisted profiles.
- Profile views, if enabled.
- Match recommendations or match calculations.
- Interest requests.
- Approved connections.
- Blocks and reports.

### Communication
- Conversations.
- Conversation participants.
- Messages.
- Message attachments.
- Read or delivery records, if supported.

### Platform operations
- Notifications.
- Notification preferences.
- Membership plans.
- Subscriptions.
- Payments and transactions.
- Admin audit logs.
- CMS content and platform settings.

Use primary keys, foreign keys, unique constraints, indexes, and appropriate deletion rules. Store dates and timestamps consistently, and define how user deletion affects related records.

## 17. Expected Backend API Areas

The backend should expose documented, versioned APIs for the main product areas.

Possible API groups:
- Authentication and account recovery.
- Profile creation, viewing, updating, and visibility.
- Photo and document upload.
- Partner preferences.
- Search and recommended matches.
- Shortlists and profile views.
- Interest requests and connection management.
- Conversations and messages.
- Notifications.
- Reports and blocks.
- Membership plans and subscriptions.
- Payment initiation and verified payment webhooks.
- Admin users, moderation, verification, reports, plans, and audit logs.

Every endpoint must validate input, authenticate the caller when required, enforce permissions, and return consistent error responses.

## 18. User Interface and Experience

The design should feel trustworthy, modern, welcoming, and easy to use.

Requirements:
- Responsive layouts for desktop, tablet, and mobile.
- Clear navigation and distinct user/admin portals.
- Guided multi-step profile creation.
- Accessible form labels and validation messages.
- Loading, success, error, and empty states.
- Consistent buttons, cards, typography, spacing, and colors.
- Search filters that are easy to understand.
- Profile cards that show only information permitted by privacy settings.
- Clear interest and connection statuses.
- A simple, private chat experience.
- Confirmation for destructive or sensitive actions.

Do not sacrifice privacy or usability for decorative UI effects.

## 19. Reliability, Performance, and Maintainability

The application should:
- Use pagination for large lists.
- Index frequently searched and joined database columns.
- Avoid unnecessary database queries.
- Handle network failures and retries safely.
- Validate all uploaded files.
- Log errors without exposing passwords, tokens, or private message contents.
- Include automated tests for important workflows.
- Provide database migrations and seed data for development.
- Separate development, testing, and production configuration.
- Include setup instructions and deployment documentation.

## 20. Testing Expectations

Test at least:
- Registration, OTP verification, login, logout, and password recovery.
- Profile creation, editing, visibility, and verification.
- Search filters and match recommendations.
- Interest request creation and status transitions.
- Connection authorization.
- Chat authorization and message persistence.
- Block and report workflows.
- Notifications.
- Subscription and payment status handling.
- Admin permissions and audit logs.
- Mobile and desktop layouts.
- Security and validation edge cases.

Include unit tests, API/integration tests, and end-to-end tests for the most important user journeys.

## 21. Development and Delivery Expectations

Work in a structured sequence:

1. Review and clarify the brief.
2. Produce a requirements specification and identify assumptions.
3. Define user roles and permissions.
4. Design user journeys and workflows.
5. Design the PostgreSQL schema and ER diagram.
6. Define API contracts.
7. Plan frontend and backend architecture.
8. Build authentication and account management.
9. Build profile management and uploads.
10. Build search and matching.
11. Build interests and connections.
12. Build chat and notifications.
13. Build admin functions.
14. Add memberships and payments if in scope.
15. Test, secure, document, and prepare deployment.

Do not generate the entire application in one unstructured code dump. Build in small, reviewable phases. Before coding a major module, explain its purpose, files, database changes, APIs, and test plan. Keep the application runnable after each phase.

## 22. Decisions to Confirm Before Implementation

The following points should be explicitly decided rather than silently assumed:
- Final product name and branding.
- Countries and regions supported at launch.
- Required and optional profile fields.
- Whether religion/community fields are included.
- Exact privacy defaults and who can view photos/contact details.
- Verification methods and verification criteria.
- Match-scoring rules and configurable weights.
- Whether chat is allowed only after mutual interest acceptance.
- Free and paid plan features, limits, and pricing.
- Payment gateway and supported payment methods.
- Email and SMS providers.
- File-storage provider and retention rules.
- Admin roles and moderation policy.
- Data retention, account deletion, and backup policy.
- Hosting, domain, and deployment environment.

---

## 23. Relationship to the PRD

This file records the original broad brief and project direction. It is intentionally not a final implementation contract.

`docs/PRD.md` should contain the refined, versioned Product Requirements Document (for example, **PRD v1.1**). The PRD should turn this brief into testable requirements: precise user stories, acceptance criteria, workflows, field rules, permissions, status transitions, non-functional targets, scope boundaries, and decisions that have been confirmed.

`docs/BUILD_PROMPTS.md` should contain the prompts and step-by-step instructions used to guide an AI coding assistant through implementation. The build prompts should follow the PRD rather than inventing product requirements independently.
