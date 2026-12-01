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
