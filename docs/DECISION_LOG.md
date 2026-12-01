# Bandhanika — Decision Log

This document compares the original ChatGPT brief (`docs/ORIGINAL_BRIEF.md`), the refined specification (`docs/PRD.md` v1.1), and our confirmed project decisions (`AGENTS.md` & `docs/BUILD_PROMPTS.md`).

---

## 1. ChatGPT Brief vs. PRD v1.1 vs. Our Decision

| # | Topic | ChatGPT Brief (`ORIGINAL_BRIEF.md`) | PRD v1.1 (`PRD.md`) | Our Decision (`AGENTS.md` / `BUILD_PROMPTS.md`) |
|---|---|---|---|---|
| 1 | **Programming Language & Stack** | Suggests React (`App.jsx` / plain JavaScript), Express, PostgreSQL; stack is flexible. | Specifies React + **TypeScript**, Express, Prisma, PostgreSQL, Socket.IO, Redis/BullMQ, `sharp`. | **Keep existing TypeScript stack** (D1): React + TypeScript + Vite + Tailwind, Express + TypeScript, Prisma, PostgreSQL, Socket.IO, Zod, React Hook Form. |
| 2 | **Account Types & Family Roles** | Separate **Bride / Groom** and **Parent / Family Profile Manager** roles; no owner OTP consent rule. | **One applicant account type** (gender is a profile field). Relatives act as **Family Delegates** requiring adult owner's OTP consent. | **Follow PRD v1.1** (D2): One applicant account type + scoped Family Delegate requiring adult owner's OTP consent. |
| 3 | **Admin Panel & Roles** | Full Admin Portal with 2 role headings (`Administrator` with RBAC + `Super Administrator`). | **No Admin Portal** in applicant scope; only a minimal network-restricted `internal-tools/` moderation tool. | **Admin Panel IN scope in Step 7** (D2, D3) with **5 roles**: Super Admin, Profile Verification Admin, Customer Support Admin, Payment Admin, Content Moderator, plus append-only audit logs and strict chat/document privacy. |
| 4 | **Paid Plans & Communication** | Paid plans included; lists *"Additional communication privileges"* as a possible paid feature. | Paid plans **out of scope** (only `entitlements` table for future); mutual-consent chat must stay free. | **Paid plans IN scope in Step 10** (D4, D7, D12) via Razorpay, **but basic mutual-consent chat and all safety features stay 100% free** (no dark patterns). |
| 5 | **Voice / Video Calls & Chat Attachments** | Includes optional image/file attachments in chat; no mention of calls. | Chat is **text-only** in this version; voice/video calls out of scope. | **Text-first chat** (D5): Voice messages, audio calls, and video calls are **excluded**. Store `message_type` so images can be added later. |
| 6 | **Password Hashing** | Argon2id **or** bcrypt. | §19 mandates Argon2id (§3 Step 1 mentions Argon2id or bcrypt). | **Argon2id strictly** (Non-Negotiable Rules — already implemented in Phase 1). |
| 7 | **Profile Statuses & Manual Approval** | 7 suggested states (`Draft`, `Pending review`, `Active`, `Hidden`, `Rejected`, `Suspended`, `Deleted`). | Owners publish directly after automated checks (`ACTIVE` or `pending owner consent`); no admin approval queue. | **9 statuses** (D9): `DRAFT`, `PENDING_VERIFICATION`, `PENDING_APPROVAL`, `APPROVED`, `ACTIVE`, `PAUSED`, `REJECTED`, `SUSPENDED`, `DELETED`, with manual first-time approval controlled by a **config setting**. |
| 8 | **Identity Document Storage** | Expects uploaded verification documents stored for admin review. | **Never store Aadhaar numbers or ID images**; use DigiLocker/liveness vendor and delete selfies. | **Hybrid safe approach** (D3, D11): Never store Aadhaar numbers; in dev/manual review, only Verification Admins can view private expiring links, and files are deleted after decision per retention config. |
| 9 | **Match Score & Reciprocity** | One-way preference matching; no fixed starting weights. | **Two-way (reciprocal) matching**; illustrative weights (Age 15, Edu 15, Religion 15, Loc 15, Occ 15, Tongue 10, Lifestyle 10, Other 5). | **Two-way reciprocal matching** (D10) with **D10 starting weights**: Age 20, Location 15, Education 15, Marital status 15, Religion/community 10, Lifestyle 10, Height 5, Other 10 (stored in settings table). |
| 10 | **Interest Status Names** | `Pending`, `Accepted`, `Declined`, `Withdrawn`, `Expired`, `Cancelled`. | `Pending`, `Accepted`, `Rejected`, `Withdrawn`, `Expired`, `Blocked`. | Use `PENDING`, `ACCEPTED`, `DECLINED` (with neutral/quiet notice), `WITHDRAWN`, `EXPIRED` (blocks handled via `blocked_users` + connection status). |
| 11 | **Trust Claims & Badges** | General trust & verification wording. | Never show unearned badges or "100% verified" / "fake-free" claims. | **Honest badges only** (D6): Reword landing page claims in Step 11 to provable statements (*"Contact-verified profiles"*, *"Report and block tools built in"*). |
| 12 | **Minimum Marriage Age** | Not specified. | Recommends Option B (18+ register; men under 21 cannot send/receive interests until 21) behind config flag. | **Configurable marriage-age flag** (D11) — exact policy option to be confirmed by you below. |
| 13 | **Docs Filenames** | Leaves doc names flexible. | `PRD.md`, `API.md`, `DATABASE.md`. | Follow `AGENTS.md`: `PROGRESS.md`, `API_DOCUMENTATION.md`, `ER_DIAGRAM.md` (keeping existing `API.md` & `DATABASE.md` intact as Phase 1 history). |

---

## 2. Decisions I Need From You

Before we begin **Step 2** (writing code and database migrations), please confirm these **5 plain-language product choices**:

1. **Minimum Marriage Age Rule (India):**
   - *Option A:* Anyone 18+ can register and send/receive interests (with a legal notice on screen).
   - *Option B (Recommended):* Anyone 18+ can register and browse, **but men under 21 cannot send or receive interests until they turn 21** (matching Indian marriage law, controlled by a setting).
   - **Question:** Do you want Option B (Recommended) or Option A?

2. **First-Time Profile Approval:**
   - *Auto-Publish:* A new profile goes live (`ACTIVE`) immediately after passing automated safety checks (dowry/phone/link filters).
   - *Manual Admin Approval (Recommended at launch):* A new profile goes to `PENDING_APPROVAL` first so a Verification Admin checks it before others see it. (Either way, it will be a toggle in Settings.)
   - **Question:** Which should be the **default** when we launch—Manual Approval or Auto-Publish?

3. **Photo Required to Publish:**
   - Should uploading at least **1 profile photo** be **required** before publishing a profile, or **optional** (so shy applicants can publish without a photo and use private photo-access requests)?
   - **Recommendation:** Make at least 1 photo optional at registration, and **configurable (default: optional, with a "blur until connected" privacy option)** so genuine privacy-conscious users aren't blocked.

4. **Free Plan vs. Paid Plan Limits (Step 5 & Step 10 Preview):**
   - Suggested starting Free Plan limits: **5 daily interests** (if unverified) / **20 daily interests** (if contact-verified), max **100 pending requests**, and **30 inbound interests/day**. Paid plans (Silver/Gold/Platinum) raise daily limits, unlock advanced filters, and add featured placement.
   - **Question:** Are these starting Free Plan numbers okay with you, and what rough monthly prices (in ₹) would you like for Silver, Gold, and Platinum?

5. **Initial Launch Focus (Optional):**
   - Do you want all of India enabled in location dropdowns from day one (we already built all 22 West Bengal districts + Indian states), or should we highlight a specific state/city/community on the public site first?
   - **Recommendation:** Keep all Indian states available in the form, and focus initial test/demo content on West Bengal + major Indian metro cities.
