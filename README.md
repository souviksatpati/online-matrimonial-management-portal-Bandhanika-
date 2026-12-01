# Bandhanika — Where Every Heart Finds Its Connection

A privacy-first, applicant-only online matrimonial platform designed in compliance with the **PRD v1.1** (`docs/PRD.md`) and the **Digital Personal Data Protection Act, 2023**.

> **Phase 1 Scope:** Foundation and Authentication only. (Profile creation, search, matching, and in-app chat are strictly deferred to subsequent phases).

---

## Technology Stack

- **Frontend:** React 18, TypeScript (strict mode), Tailwind CSS, Vite
- **Backend:** Node.js, Express.js, TypeScript (strict mode)
- **Database & ORM:** PostgreSQL with Prisma ORM
- **Password Hashing:** Argon2id (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 4`)
- **Session Architecture:** Stateful session records backed by `account_sessions`, delivered via `HttpOnly`, `SameSite=Lax` cookies
- **Security Middleware:** Helmet (CSP, HSTS, frame denial), CORS allowlist, Double-Submit CSRF protection (`csrf-csrf`), Rate Limiting (`express-rate-limit`)
- **Logging:** Structured logging (`pino`) with automatic redaction of passwords, OTPs, session tokens, and sensitive headers
- **Testing:** Vitest, Supertest

---

## Directory Structure (PRD Section 20 & 20.1)

```
matrimonial-portal/
├── client/                      # React + TypeScript + Tailwind CSS (Vite)
│   ├── src/
│   │   ├── components/          # Reusable UI & Navbar components
│   │   ├── context/             # AuthContext (session state)
│   │   ├── pages/auth/          # Register, VerifyOtp, Login, LoginOtp, ForgotPassword, ResetPassword
│   │   ├── pages/dashboard/     # Placeholder Dashboard with active session management
│   │   └── services/            # Axios API client with automatic CSRF token interception
├── server/                      # Express + TypeScript backend
│   ├── prisma/
│   │   ├── schema.prisma        # Complete Phase 1 schema + relations
│   │   └── migrations/          # PostgreSQL initial migration
│   └── src/
│       ├── config/              # Zod-validated environment config
│       ├── middleware/          # Security headers, CORS, CSRF, Rate Limiting, Request Logger, Error Handler
│       ├── modules/
│       │   ├── auth/            # Registration, verification, login, sessions, password reset
│       │   ├── otp/             # Argon2id-hashed OTP service with attempt and resend limits
│       │   ├── session/         # Stateful session service, remote session revocation
│       │   └── notification/    # INotificationProvider interface (Console/mock for dev)
│       └── utils/               # Argon2id password hashing, random Matrimony ID generator, logger
├── docs/
│   ├── PRD.md                   # Full product specification (v1.1)
│   ├── API.md                   # API specification and endpoints
│   └── DATABASE.md              # Database tables and column definitions
├── .env.example                 # Template for environment configuration
├── package.json                 # Monorepo workspaces definition
└── README.md
```

---

## Quick Start & Setup

### 1. Prerequisites
- Node.js (v18+ or v20+)
- npm (v9+)
- PostgreSQL (v14+) running locally or via Docker

### 2. Environment Configuration
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Ensure `DATABASE_URL`, `SESSION_SECRET`, and `CSRF_SECRET` are set in `.env`.

### 3. Install Dependencies
```bash
npm install
```

### 4. Database Setup & Migrations
Generate Prisma Client and apply migrations:
```bash
cd server
npm run prisma:generate
npm run prisma:migrate
cd ..
```

---

## Running the Application

### Running the Backend Server
```bash
npm run dev:server
```
*Backend runs at `http://localhost:5000` with `/api/health` available.*

### Running the Frontend Client
```bash
npm run dev:client
```
*Frontend runs at `http://localhost:5173` with proxy configured to backend.*

---

## Running Tests & Typechecks

### Run All Unit and Integration Tests:
```bash
npm test
```
*Executes all 20 tests across 6 test suites covering OTP, password hashing, 18+ age checks, registration, dual OTP verification, lockout, mobile login, password reset, and CSRF protection.*

### Run Typechecks:
```bash
npm run typecheck
```

### Run Linters:
```bash
npm run lint
```

### Production Build:
```bash
npm run build
```

---

## Phase 1 Feature Checklist (PRD §3 Step 1, §17.1, §22)

- [x] **Monorepo Scaffold:** TypeScript strict mode, ESLint, Prettier, client & server workspaces.
- [x] **Registration (PRD §3 Step 1):** Full name, email, mobile, password, 18+ date of birth validation, "profile for" field, terms & privacy notice consent with timestamp and version.
- [x] **Dual OTP Verification:** Email OTP & Mobile OTP (hashed with Argon2id at rest, 10-minute expiry, 5-attempt limit, 60s resend cooldown).
- [x] **Truthful Badge (PRD §4.4):** Verification Level 1 ("Contact verified") set only after **both** email and mobile are verified.
- [x] **Password Login:** Argon2id verification with timing attack mitigation (dummy hash compare).
- [x] **Account Lockout:** Exponential backoff lockout after 5 consecutive failed login attempts (HTTP 423 Locked).
- [x] **Alternative Mobile OTP Login (PRD §17.1 v1.1):** Passwordless mobile login via OTP.
- [x] **Session Management:** Secure HttpOnly, SameSite=Lax session cookies, session listing, remote revocation, and revocation of all sessions on password change.
- [x] **Password Reset:** Verified channel reset with generic response (zero user enumeration).
- [x] **Security Middleware:** Helmet headers (CSP, HSTS), CORS allowlist, double-submit CSRF cookie protection, endpoint rate limiting.
- [x] **Structured Logging:** Pino structured logger with strict redaction of passwords, tokens, hashes, OTPs, and sensitive headers.
- [x] **Accessible Frontend:** Accessible forms (labels, keyboard navigation, clear error alerts), mobile-first responsive design.

