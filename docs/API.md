# API Documentation — Phase 1 (Foundation & Authentication)

All endpoints reside under the `/api` prefix and return standard JSON responses.

## Standard Response Envelope

### Success
```json
{
  "success": true,
  "data": { ... }
}
```

### Error
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "details": [ ... ]
  }
}
```

---

## Security Headers & CSRF
All mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) require a double-submit CSRF token passed via:
- Header: `x-csrf-token`
- Cookie: `matrimony_csrf`

Obtain a token via `GET /api/auth/csrf-token`.

---

## Authentication Endpoints

### 1. `GET /api/auth/csrf-token`
- **Description:** Issues a CSRF token and sets the `matrimony_csrf` cookie.
- **Response (200):**
  ```json
  {
    "success": true,
    "csrfToken": "..."
  }
  ```

### 2. `POST /api/auth/register`
- **Description:** Registers an applicant account (PRD §3 Step 1).
- **Rate Limit:** 5 requests per 15 minutes per IP.
- **Request Body:**
  ```json
  {
    "fullName": "Aarav Sharma",
    "email": "aarav.sharma@example.com",
    "mobile": "+919876543210",
    "password": "SecurePassword@123",
    "confirmPassword": "SecurePassword@123",
    "gender": "male",
    "dateOfBirth": "1995-05-15",
    "profileFor": "self",
    "termsAccepted": true,
    "privacyAccepted": true
  }
  ```
- **Response (201):**
  ```json
  {
    "success": true,
    "data": {
      "userId": "usr_...",
      "matrimonyId": "MTR8K3P9X2",
      "message": "Account registered successfully. Verification codes have been sent to your email and mobile."
    }
  }
  ```

### 3. `POST /api/auth/verify-email`
- **Description:** Verifies email via OTP.
- **Rate Limit:** 10 requests per 15 minutes.
- **Request Body:**
  ```json
  {
    "userId": "usr_...",
    "otp": "123456"
  }
  ```
- **Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "emailVerified": true,
      "verificationLevel": 0,
      "accountStatus": "pending_verification"
    }
  }
  ```
  *(Note: `verificationLevel` upgrades to `1` ("Contact verified") only after both email and mobile are verified).*

### 4. `POST /api/auth/verify-mobile`
- **Description:** Verifies mobile number via OTP.
- **Rate Limit:** 10 requests per 15 minutes.
- **Request Body:**
  ```json
  {
    "userId": "usr_...",
    "otp": "654321"
  }
  ```
- **Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "mobileVerified": true,
      "verificationLevel": 1,
      "accountStatus": "active"
    }
  }
  ```

### 5. `POST /api/auth/resend-otp`
- **Description:** Resends an OTP to email or SMS. Enforces 60-second cooldown and max 3 resends.
- **Request Body:**
  ```json
  {
    "userId": "usr_...",
    "channel": "email"
  }
  ```

### 6. `POST /api/auth/login`
- **Description:** Authenticates with Email or Mobile + Password. Sets HttpOnly, SameSite session cookie.
- **Rate Limit:** 10 requests per 15 minutes per IP.
- **Lockout:** 5 failed attempts trigger exponential backoff lockout (423 Locked).
- **Request Body:**
  ```json
  {
    "identifier": "aarav.sharma@example.com",
    "password": "SecurePassword@123"
  }
  ```
- **Response (200):**
  ```json
  {
    "success": true,
    "data": {
      "user": {
        "id": "usr_...",
        "matrimonyId": "MTR8K3P9X2",
        "fullName": "Aarav Sharma",
        "email": "aarav.sharma@example.com",
        "mobile": "+919876543210",
        "gender": "male",
        "verificationLevel": 1,
        "emailVerified": true,
        "mobileVerified": true,
        "accountStatus": "active"
      },
      "expiresAt": "2026-12-09T16:00:00.000Z"
    }
  }
  ```

### 7. `POST /api/auth/login-otp/request`
- **Description:** Requests a 6-digit one-time code for mobile login. Returns generic success to prevent account enumeration.
- **Request Body:**
  ```json
  {
    "mobile": "+919876543210"
  }
  ```

### 8. `POST /api/auth/login-otp/verify`
- **Description:** Authenticates with mobile OTP.
- **Request Body:**
  ```json
  {
    "mobile": "+919876543210",
    "otp": "123456"
  }
  ```

### 9. `GET /api/auth/me`
- **Description:** Returns the authenticated applicant's profile data.
- **Headers:** Requires active session cookie or `Authorization: Bearer <token>`.

### 10. `POST /api/auth/logout`
- **Description:** Revokes current session and clears the session cookie.

### 11. `GET /api/auth/sessions`
- **Description:** Lists all active sessions for the user with device info.

### 12. `DELETE /api/auth/sessions/:sessionId`
- **Description:** Revokes a specific active session.

### 13. `DELETE /api/auth/sessions`
- **Description:** Revokes all active sessions for the applicant.

### 14. `POST /api/auth/forgot-password`
- **Description:** Initiates password reset. Always returns a generic response (no account enumeration).
- **Request Body:**
  ```json
  {
    "identifier": "aarav.sharma@example.com"
  }
  ```

### 15. `POST /api/auth/reset-password`
- **Description:** Consumes reset OTP, updates Argon2id password hash, and revokes all active sessions.
- **Request Body:**
  ```json
  {
    "identifier": "aarav.sharma@example.com",
    "otp": "123456",
    "newPassword": "NewStrongPassword@2026",
    "confirmNewPassword": "NewStrongPassword@2026"
  }
  ```

