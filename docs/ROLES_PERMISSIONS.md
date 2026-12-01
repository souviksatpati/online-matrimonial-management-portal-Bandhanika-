# Bandhanika — Roles & Permissions Matrix

**Sources:** `AGENTS.md` (D2, D3), `docs/PRD.md` (§2, §10.3, §16), `docs/ORIGINAL_BRIEF.md` (§3, §12)

---

## 1. Role Definitions

### 1.1 User Portal Roles
1. **Applicant (Owner):** Eligible adult (18+) who owns the account and matrimonial profile. Always the legal account holder.
2. **Family Delegate:** Parent, guardian, sibling, or relative invited by the Owner and approved via an OTP sent to the Owner's verified mobile. Access is scoped to one or more of:
   - `view_only`
   - `edit_profile`
   - `respond_to_interests`
   *(Note: Delegate messaging is **OFF by default** and delegates can never change login credentials, export data, or delete the account.)*

### 1.2 Admin Portal Roles (`/admin`, Step 7)
1. **Super Admin:** Full operational access, manages admin users/roles, platform settings (matching weights, limits, manual approval toggle), CMS, and views append-only audit logs.
2. **Profile Verification Admin:** Reviews first-time pending profiles (if manual approval is enabled), photo moderation queue, and Level 2/3 verification requests. **Only role permitted to view private verification documents.**
3. **Customer Support Admin:** Handles support tickets, user inquiries, and Grievance Officer complaints; can view basic non-sensitive account status to assist users.
4. **Payment Admin:** Manages membership plans, entitlements, payment transactions, invoices, and refunds.
5. **Content Moderator:** Reviews user reports, automated risk/content flags (dowry, contact leaks, scam patterns), issues hides/suspensions/restores, and handles appeals.

---

## 2. Strict Non-Negotiable Privacy & Separation Rules
- **No Admin Chat Snooping:** Admins can **NEVER** read private chat conversations unless a participant explicitly attached specific messages as evidence inside a submitted report.
- **No Admin Profile Editing:** Admins can approve, reject (with reason), request corrections, hide, suspend, or ban profiles—they **cannot** edit an applicant's profile fields.
- **Document Isolation:** Only **Profile Verification Admin** can access verification review details and expiring selfie links. Super Admin and every other role are denied. Selfies are stored privately and deleted on the configured retention schedule; government-ID images and numbers are never stored.
- **Two-Reviewer Permanent Ban:** Permanent account bans require approval by **two** authorized reviewers (Content Moderator / Super Admin).
- **Append-Only Audit Trail:** Every admin action (who, what, target, reason, timestamp) is written to `admin_audit_logs` / `moderation_actions`.

---

## 3. Permissions Matrix

**Legend:** `Yes` = Allowed | `Scoped` = Allowed only if granted by Owner OTP | `Evidence Only` = Only messages attached to a report | `No` = Forbidden (403 on server)

| Module / Action | Applicant (Owner) | Family Delegate | Super Admin | Profile Verification Admin | Customer Support Admin | Payment Admin | Content Moderator |
|---|---|---|---|---|---|---|---|
| **Authentication & Account** | | | | | | | |
| Register / Login / Logout / Sessions | Yes (Own) | Yes (Own session) | Yes (`/admin`) | Yes (`/admin`) | Yes (`/admin`) | Yes (`/admin`) | Yes (`/admin`) |
| Change owner email, mobile, or password | Yes | **No** | No | No | No | No | No |
| Export personal data / Delete owner account | Yes | **No** | No | No | No | No | No |
| Manage Family Delegates (Invite / Revoke) | Yes | **No** | No | No | No | No | No |
| **Profile & Photos** | | | | | | | |
| View own profile & completeness | Yes | `Scoped` | View Only | View Only | View basic | View basic | View Only |
| Edit allow-listed profile fields (bio, marital status, height, religion, language, city/state) | Yes | `Scoped` (`edit_profile`) | **No** | **No** | **No** | **No** | **No** |
| Upload / reorder / delete photos | Yes | **No** | **No** | **No** | **No** | **No** | **No** |
| Publish / Pause / "I found my match" | Yes | **No** (Needs owner consent) | No | No | No | No | No |
| Approve / Reject pending profile or photo | No | No | Yes | **Yes** | No | No | Yes (Photos/Flags) |
| **Search, Matching & Shortlist** | | | | | | | |
| Search active profiles (per visibility) | Yes | **No** | No | No | No | No | No |
| View the candidate profile the owner shared | Yes | `Scoped` (`view_only` or `edit_profile`) | No | No | No | No | No |
| Manage Shortlist & Saved Searches | Yes | **No** | No | No | No | No | No |
| **Interests & Connections** | | | | | | | |
| Send / Withdraw interest | Yes | **No** | No | No | No | No | No |
| Accept / Decline interest (labelled if delegate) | Yes | `Scoped` (`respond_to_interests`) | No | No | No | No | No |
| Request / Approve / Revoke contact sharing | Yes | **No** | No | No | No | No | No |
| **Messaging (Chat)** | | | | | | | |
| Send / Read 1-to-1 chat (Active connection) | Yes | **No** (Off by default) | **No** | **No** | **No** | **No** | **No** |
| Read messages attached to a safety report | Yes (Own) | No | `Evidence Only` | No | No | No | `Evidence Only` |
| **Verification** | | | | | | | |
| Submit Level 2 / Level 3 verification | Yes | **No** | No | No | No | No | No |
| View verification review details & approve/reject | No | No | **No** | **Yes** | No | No | No |
| **Trust, Safety & Moderation** | | | | | | | |
| Block / Unblock / Report another user | Yes | `Scoped` | No | No | No | No | No |
| View reports, flags & risk scores | Own submitted | No | Yes | No | View status | No | **Yes** |
| Hide / Suspend / Restore / Request Re-verify | No | No | Yes | Yes (Re-verify) | No | No | **Yes** |
| Permanent Ban (requires 2 reviewers) | No | No | **Yes** | No | No | No | **Yes** (Co-sign) |
| Handle Appeals | Submit (1x) | No | **Yes** | Yes (Verification) | No | No | **Yes** |
| **Support & Grievance** | | | | | | | |
| Create & view own support tickets | Yes | No | Yes | No | **Yes** | No | No |
| Assign, reply & close support/grievance tickets | No | No | Yes | No | **Yes** | Payment tickets | No |
| **Memberships & Payments** | | | | | | | |
| View plans, checkout, view own invoices | Yes | **No** | View | No | View | **Yes** (All) | No |
| Create/Edit plans & entitlements | No | No | **Yes** | No | No | **Yes** | No |
| Issue Refunds | No | No | **Yes** | No | No | **Yes** | No |
| **Platform Operations & CMS** | | | | | | | |
| Manage CMS (FAQs, pages, banners, stories) | No | No | **Yes** | No | Yes (FAQs) | No | No |
| Edit system settings (weights, limits, flags) | No | No | **Yes** | No | No | No | No |
| Manage Admin Users & Roles | No | No | **Yes** | No | No | No | No |
| View Append-Only Admin Audit Logs | No | No | **Yes** | No | No | No | No |
