# Bandhanika Incident & Security Runbook

## 1. Purpose
Plain-language emergency procedures for handling outages, security breaches, abuse spikes, and database recovery on Bandhanika.

---

## 2. Severity Levels & Response Targets
| Severity | Examples | Initial Response | Escalation |
|---|---|---|---|
| **SEV-1 (Critical)** | Site down, database unreachable, suspected data breach, payment webhook failure | Immediate (< 15 min) | Lead Engineer + Grievance Officer |
| **SEV-2 (High)** | Photo storage errors, OTP/email delivery outage, spike in scam reports | < 1 hour | On-call Engineer + Content Moderator |
| **SEV-3 (Medium)** | Single-page UI bug, slow search query, minor support backlog | < 24 hours | Next business sprint |

---

## 3. Suspected Data Breach Procedure (India: CERT-In & DPDP Act 2023)
1. **Contain immediately:**
   - Rotate compromised secrets (`SESSION_SECRET`, `CSRF_SECRET`, `PHOTO_SIGNING_SECRET`, `FIELD_ENCRYPTION_KEY`, Razorpay keys) in `.env` / hosting secrets manager.
   - Revoke active sessions in `account_sessions` and `admin_sessions` (`UPDATE account_sessions SET revoked_at = NOW() WHERE revoked_at IS NULL;`).
   - Disable affected admin or API accounts (`is_active = false`).
2. **Preserve evidence:**
   - Export `admin_audit_logs`, `account_activities`, and server HTTP/error logs before restarting containers.
   - Never delete or alter `admin_audit_logs`.
3. **Statutory Notifications (Mandatory):**
   - **CERT-In:** Report qualifying cyber incidents to CERT-In (`incident@cert-in.org.in`) within **6 hours** of noticing the incident (per CERT-In Directions, 2022).
   - **DPDP Act 2023:** Notify the Data Protection Board of India and affected users in plain language once breach scope is confirmed.
   - **Grievance Officer:** Log the incident reference under the statutory Grievance Officer (`GRIEVANCE_OFFICER_EMAIL`).

---

## 4. Database Outage or Accidental Corruption Recovery
1. Check PostgreSQL health via `GET /api/health` (`database: "ok"`).
2. Stop incoming writes (put reverse proxy / hosting in maintenance mode).
3. Verify latest verified `.dump` file in `backups/` (created by `scripts/backup.ps1`).
4. Restore to a staging database first if possible, or run:
   ```powershell
   .\scripts\restore.ps1 -BackupFile ".\backups\bandhanika_YYYYMMDD_HHMMSS.dump"
   ```
5. Run `npx prisma migrate status` inside `server/` to confirm schema alignment, then restart the API server.

---

## 5. Abuse, Harassment, or Scam Surge
1. Run threshold evaluation manually if needed (`POST /api/admin/reports/run-thresholds` as Content Moderator or Super Admin).
2. Review flagged profiles in `/admin` -> **Reports Queue**.
3. For confirmed financial fraud or impersonation, apply **2-reviewer permanent ban** (D3 / PRD §10.3) and preserve report evidence snapshots.

---

## 6. Payment Webhook Failure ("Paid but Plan Not Active")
1. Check `webhook_events` and `payment_transactions` for `CREATED` transactions older than 10 minutes.
2. Verify `RAZORPAY_WEBHOOK_SECRET` matches the Razorpay Dashboard webhook configuration.
3. Replay the missed webhook event from the Razorpay Dashboard — `payment.service.ts` uses `webhook_events.event_id` idempotency so replaying is safe and will not double-activate.
