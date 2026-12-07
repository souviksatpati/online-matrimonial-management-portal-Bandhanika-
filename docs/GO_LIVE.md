# Bandhanika Go-Live Checklist

> **CRITICAL:** Turn demo login OFF (`DEMO_LOGIN_ENABLED=false`) before real users join.

Complete every item below before opening Bandhanika to the public.

---

## 1. Legal & Compliance (India — DPDP Act 2023 & Marriage Rules)
- [ ] **Lawyer Review of Legal Drafts:** Have qualified Indian legal counsel review and approve `/privacy` (`PrivacyPolicyPage.tsx`) and `/terms` (`TermsOfServicePage.tsx`), then remove the `"Draft Document – Subject to Final Legal Review"` banner.
- [ ] **Grievance Officer Details:** Confirm real name, monitored email, and phone number in `GRIEVANCE_OFFICER_NAME`, `GRIEVANCE_OFFICER_EMAIL`, and `GRIEVANCE_OFFICER_PHONE` (DPDP Act §10.5 & §18.1).
- [ ] **Minimum Marriage Age Flag:** Confirm `MARRIAGE_AGE_MALE_RESTRICTION` setting with legal counsel (PRD §2.4).
- [ ] **Terms/Privacy Versioning:** Confirm `TERMS_VERSION` and `PRIVACY_VERSION` match published legal documents.

## 2. Telecom & Messaging Registrations (TRAI DLT & Meta)
- [ ] **TRAI DLT Registration (India SMS):** Register Principal Entity, Sender Header (e.g., `BNDHNK`), and every OTP/alert SMS template on a TRAI DLT portal; connect real SMS provider adapter (replace dev mock).
- [ ] **Transactional Email (SMTP/SES/Resend):** Configure `SMTP_*` / production email provider with SPF, DKIM, and DMARC records on your sending domain.
- [ ] **WhatsApp Business API (Optional):** If enabling WhatsApp alerts, register Meta Business Manager account and get template approvals; implement real provider adapter.

## 3. Payments & Tax (Razorpay & GST)
- [ ] **Razorpay Live Keys:** Complete Razorpay KYC, set live `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET`.
- [ ] **Webhook Endpoint:** Register `https://api.bandhanika.com/api/payments/webhook` in Razorpay Dashboard for `payment.captured`, `payment.failed`, and `refund.processed`.
- [ ] **GST & Invoicing:** Verify GSTIN, SAC code, and CGST/SGST invoice details with your Chartered Accountant.

## 4. Storage, Verification & Security
- [ ] **Private S3/R2 Bucket:** Configure `STORAGE_PROVIDER=s3` with private bucket (Block Public Access ON, CORS restricted).
- [ ] **Photo & Identity Verification Providers:** Connect real automated photo moderation scanner (`PHOTO_SCANNER_PROVIDER`), review `AUTO_APPROVE_PHOTOS` (currently `true` for testing — set `false` or enable automated moderation before launch), and configure verification workflow (`VERIFICATION_PROVIDER`).
- [ ] **Strong Secrets:** Replace all `dev_*` / `dev_only_*` secrets with 64-char random values.
- [ ] **Admin 2FA:** Set `ADMIN_TOTP_ENFORCED=true` and verify every admin account has TOTP 2FA enrolled.
- [ ] **Automated Backups:** Schedule daily `pg_dump` backups (see `scripts/backup.ps1`) and test restore at least once on staging.

## 5. Operations & Staffing
- [ ] **Moderation Team:** Onboard Profile Verification Admin, Content Moderator, Customer Support Admin, and Payment Admin accounts with least-privilege roles.
- [ ] **Runbook Walkthrough:** Review `docs/INCIDENT_RUNBOOK.md` with the team (including 6-hour CERT-In breach reporting window).
- [ ] **Monitoring:** Set uptime monitor on `GET /api/health` (alert if `status !== "ok"`).
