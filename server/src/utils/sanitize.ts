const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'password_hash',
  'confirmpassword',
  'confirm_password',
  'newpassword',
  'new_password',
  'currentpassword',
  'current_password',
  'otp',
  'otphash',
  'otp_hash',
  'token',
  'sessiontoken',
  'session_token',
  'sessiontokenhash',
  'session_token_hash',
  'authorization',
  'cookie',
  'set-cookie',
  'csrftoken',
  'csrf_token',
  'secret',
  'aadhaar',
  'messagebody',
  'message_body',
]);

/**
 * Recursively redacts sensitive keys from objects before logging
 */
export function sanitizeLogData(data: unknown): unknown {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data !== 'object') {
    return data;
  }

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeLogData(item));
  }

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    const lowerKey = key.toLowerCase().replace(/[-_]/g, '');

    if (SENSITIVE_KEYS.has(lowerKey)) {
      sanitized[key] = '[REDACTED]';
    } else if (value && typeof value === 'object') {
      sanitized[key] = sanitizeLogData(value);
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
}

