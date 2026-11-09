# Database Architecture & Schema — Phase 1

Database engine: **PostgreSQL** with **Prisma ORM**.

## Phase 1 Active Tables

### 1. `users` (§14.1 Table 1)
Core login identity, verification level, and account status.
- `id` (UUID PK): Non-sequential primary key.
- `matrimony_id` (VARCHAR(12) UNIQUE): Random non-sequential display ID (e.g. `MTR7X9K2P4`).
- `full_name` (VARCHAR(100)): Trimmed legal name.
- `email` (VARCHAR(254) UNIQUE): Normalized lowercase email.
- `mobile` (VARCHAR(20) UNIQUE): E.164 phone number.
- `password_hash` (TEXT): Argon2id password hash.
- `gender` (VARCHAR(20)): 'male', 'female', 'other'.
- `date_of_birth` (DATE): Required age 18+.
- `profile_for` (VARCHAR(30)): 'self', 'parent', 'guardian', 'sibling', 'relative', 'other'.
- `account_status` (VARCHAR(30)): 'pending_verification', 'active', 'deactivated', 'suspended', 'banned'.
- `verification_level` (INT): 0 (Registered), 1 (Contact verified), 2 (Photo verified), 3 (Govt ID verified).
- `email_verified` (BOOLEAN): default `false`.
- `mobile_verified` (BOOLEAN): default `false`.
- `failed_login_attempts` (INT): default `0`.
- `lockout_until` (TIMESTAMPTZ): nullable.
- `last_login_at` (TIMESTAMPTZ): nullable.
- `password_changed_at` (TIMESTAMPTZ): nullable.
- `created_at` (TIMESTAMPTZ): default `now()`.
- `updated_at` (TIMESTAMPTZ): auto-updated.

### 2. `account_sessions` (§14.3 Table 25)
Stateful cookie sessions.
- `id` (UUID PK)
- `user_id` (UUID FK → `users.id` ON DELETE CASCADE)
- `session_token_hash` (TEXT): SHA-256 hash of 32-byte cryptographically secure random token.
- `device_info` (JSONB): Parsed user-agent, platform, browser.
- `ip_hash` (VARCHAR(64)): SHA-256 of IP address (raw IP is never stored).
- `is_new_device` (BOOLEAN): Flags new devices for security alerts.
- `expires_at` (TIMESTAMPTZ): 30-day session expiry.
- `last_active_at` (TIMESTAMPTZ)
- `revoked_at` (TIMESTAMPTZ): Null for active sessions.
- `revoke_reason` (VARCHAR(50)): 'logout', 'password_change', 'manual', 'expired'.
- `created_at` (TIMESTAMPTZ)

### 3. `otp_verifications` (§14.3 Table 27)
One-time verification codes for contact verification, login, and password resets.
- `id` (UUID PK)
- `user_id` (UUID FK → `users.id` ON DELETE CASCADE)
- `purpose` (VARCHAR(40)): 'email_verify', 'mobile_verify', 'password_reset', 'mobile_login'.
- `channel` (VARCHAR(20)): 'email', 'sms'.
- `otp_hash` (TEXT): Argon2id hash of 6-digit code.
- `attempt_count` (INT): Default `0`.
- `max_attempts` (INT): Default `5`.
- `resend_count` (INT): Default `0`.
- `next_resend_at` (TIMESTAMPTZ): Enforces 60-second resend cooldown.
- `expires_at` (TIMESTAMPTZ): 10-minute expiry (15-min for password reset).
- `used_at` (TIMESTAMPTZ): Null until consumed.
- `created_at` (TIMESTAMPTZ)

### 4. `user_consents` (§14.1 Table 12 & §14.3a Table 44)
DPDP Act & legal consent records with versioning and audit trails.
- `id` (UUID PK)
- `user_id` (UUID FK → `users.id` ON DELETE CASCADE)
- `consent_type` (VARCHAR(50)): 'terms', 'privacy', 'marketing_sms', 'whatsapp'.
- `version` (VARCHAR(20)): e.g. "1.0".
- `accepted` (BOOLEAN): Default `true`.
- `accepted_at` (TIMESTAMPTZ): Default `now()`.
- `withdrawn_at` (TIMESTAMPTZ): Nullable.
- `ip_hash` (VARCHAR(64)): SHA-256 hash.
- `user_agent_hash` (VARCHAR(64)): SHA-256 hash.
- `created_at` (TIMESTAMPTZ)

### 5. `account_activity` (§14.3 Table 26)
Immutable security audit trail.
- `id` (UUID PK)
- `user_id` (UUID FK → `users.id` ON DELETE CASCADE)
- `event_type` (VARCHAR(60)): 'register', 'login', 'login_otp', 'logout', 'password_reset', 'session_revoked', 'lockout', 'new_device_alert'.
- `ip_hash` (VARCHAR(64))
- `device_info` (JSONB)
- `metadata` (JSONB)
- `created_at` (TIMESTAMPTZ)

### 6. `user_verifications` (§14.1 Table 10 & §14.3a)
Verification records for truthful badges.
- `id` (UUID PK)
- `user_id` (UUID FK → `users.id` ON DELETE CASCADE)
- `level` (INT): 1 (Contact), 2 (Photo), 3 (Govt ID), 4 (Work email).
- `method` (VARCHAR(50)): 'otp', 'liveness_selfie', 'digilocker'.
- `result` (VARCHAR(30)): 'passed', 'failed', 'pending'.
- `vendor_ref` (VARCHAR(100))
- `verified_at` (TIMESTAMPTZ)
- `expires_at` (TIMESTAMPTZ)
- `created_at` (TIMESTAMPTZ)

---

## Migrations
Initial migration created:
`prisma/migrations/20261109000000_init_auth/migration.sql`

To apply to PostgreSQL:
```bash
cd server
npx prisma migrate deploy
```

