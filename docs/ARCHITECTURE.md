# Bandhanika — System & Security Architecture

**Sources:** `docs/PRD.md` (§17, §19, §20), `AGENTS.md` (D1, D3, D7, Non-Negotiable Rules)

---

## 1. System Architecture Diagram

```mermaid
flowchart TB
    subgraph ClientTier["Client Layer (HTTPS)"]
        Browser["User / Admin Browser\n(Desktop & Mobile)"]
        ReactApp["React 18 + TypeScript + Vite + Tailwind\n• Applicant Portal (/, /dashboard, /account, ...)\n• Admin Portal (/admin)\n• React Hook Form + Zod"]
        Browser --> ReactApp
    end

    subgraph ApiTier["Application & Real-Time Tier (Node.js)"]
        ExpressAPI["Express + TypeScript REST API (/api/*)\n• Helmet, CORS, CSRF, Rate Limiters\n• Auth & RBAC Middleware\n• Zod Request Validation\n• Sharp + pHash Media Pipeline"]
        SocketIO["Socket.IO Server\n• Session-Cookie Auth Handshake\n• 1-to-1 Chat Rooms & Receipts\n• Anti-Fraud Guardrails"]
        Jobs["Background Job Runner (BullMQ / Cron)\n• Interest 30d Expiry & Reminders\n• Daily Recommendations\n• Automated Moderation Thresholds\n• Retention & Deletion Purge\n• Notification Digests & Subscription Expiry"]
    end

    subgraph DataTier["Data & Private Storage"]
        Postgres[("PostgreSQL 18 (Prisma ORM)\n• Applicant & Profile Tables\n• search_profiles Read Model\n• Interests, Connections, Chat\n• Admin & Append-Only Audit Logs\n• Plans, Subscriptions, Payments")]
        PrivateStorage["Private File Storage\n(Storage Interface)\n• Dev: LocalPrivateStorage (non-public)\n• Prod: Private S3 / Object Storage\n• Signed Expiring URLs Only"]
    end

    subgraph ExternalTier["External Providers (Safe Dev Mocks + Prod Env Keys)"]
        EmailSMS["Email & SMS Providers\n• Dev: Local Mailbox & Dev OTP Mock\n• Prod: Nodemailer SMTP + DLT SMS"]
        Razorpay["Razorpay Gateway\n• Dev: Test Mode / Mock Gateway\n• Prod: Orders + Signed Webhooks"]
        KYC["Verification Adapters (Level 2/3)\n• Dev: Admin Review Queue\n• Prod: Liveness & DigiLocker APIs"]
    end

    ReactApp -- "HTTPS JSON + HttpOnly Cookie + CSRF" --> ExpressAPI
    ReactApp -- "WSS (Cookie Auth)" --> SocketIO
    ExpressAPI --> Postgres
    SocketIO --> Postgres
    Jobs --> Postgres
    ExpressAPI --> PrivateStorage
    ExpressAPI --> EmailSMS
    Jobs --> EmailSMS
    ExpressAPI --> Razorpay
    Razorpay -- "Signed Webhook" --> ExpressAPI
    ExpressAPI --> KYC
```

---

## 2. Folder Structure Alignment (`docs/PRD.md` §20)
- **`client/src/`**: Feature-organized React + TypeScript app (`pages/auth`, `pages/dashboard`, `pages/account`, `pages/profile`, `pages/search`, `pages/matches`, `pages/interests`, `pages/messages`, `pages/settings`, `pages/admin`, `features/profile/`, `services/`, `context/`, `i18n/`).
- **`server/src/`**: Modular Express + TypeScript backend (`config/`, `middleware/`, `modules/{auth,profile,education,career,family,preferences,photos,search,matches,interests,connections,messages,shortlist,notifications,blocks,reports,settings,verification,delegates,photo-access,contact-sharing,risk,admin,payments,jobs}/`, `services/`, `utils/`).
- **`server/prisma/`**: `schema.prisma` and versioned migrations only.

---

## 3. Security Architecture

### 3.1 Authentication, Sessions & CSRF
- **Passwords:** Hashed exclusively with **Argon2id**. Never logged or returned.
- **Sessions:** Stateful random 32-byte tokens stored as SHA-256 hashes in `account_sessions`. Sent via `HttpOnly`, `SameSite=Lax` (`Strict` for admin), and `Secure` (production) cookies.
- **CSRF:** Double-submit token (`matrimony_csrf` cookie + `x-csrf-token` header) required on all mutating routes (`POST`, `PUT`, `PATCH`, `DELETE`).
- **Admin Isolation:** `/admin` uses separate tables (`admin_users`, `admin_roles`), separate session cookies, stricter timeouts, and mandatory TOTP 2FA (dev bypass allowed only when `NODE_ENV=development`).

### 3.2 Authorization & IDOR Prevention
- Every protected endpoint validates session identity and resource ownership/membership on the **server**.
- Changing a UUID or `matrimony_id` in any URL or payload cannot bypass ownership, block rules, `hidden_from_rules`, or conversation membership.
- Search and recommendations read exclusively from `search_profiles` so private fields (phone, email, full address, PIN, encrypted horoscope, family names) never enter search responses.

### 3.3 Data Protection & Privacy by Design
- **Column-Level Encryption:** Birth time/place (`profile_horoscope_details`) and sensitive family names encrypted at rest using `.env` keys.
- **Aadhaar & ID Rule:** Aadhaar numbers and ID images are **never stored** permanently; only `{ level, method, result, vendor_ref, verified_at }` are kept, and temporary verification files in dev mode are purged after decision.
- **Log Redaction:** Request logger and error handler strip passwords, OTPs, session tokens, and chat message bodies. Raw DB/Prisma errors are never returned to clients.

### 3.4 Media & Upload Security
- Uploads inspected by `sharp` (real image decoding, not extension-only), capped at 5 MB, min 400×400px, max 6 photos.
- All EXIF/GPS metadata is stripped; images are re-encoded to WebP and stored outside the web root (`LocalPrivateStorage` in dev, private S3 in prod).
- Served only via authorized endpoints with short-lived signed URLs checking visibility, blur-until-connected, and block status.

### 3.5 Production Safety Guards
- On startup, if `NODE_ENV === 'production'`, the server **refuses to start** if any development mock is enabled (`devDb`, mock SMS/OTP display, local unconfigured photo storage, or mock Razorpay).
- Seed scripts check `NODE_ENV` and refuse to run in production.
