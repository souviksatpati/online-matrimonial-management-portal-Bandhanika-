/**
 * Client-Side Content Moderation Rules for Bandhanika
 * Enforces PRD privacy and safety rules:
 * - Blocks personal phone numbers, emails, URLs, social handles, and UPI IDs
 * - Blocks dowry demands or expectations
 */

export interface ModerationResult {
  isValid: boolean;
  issues: string[];
}

// Regex patterns for prohibited content
const PHONE_PATTERN = /(\+?91[\s-]?)?[6-9]\d{9}|\b\d{5}[\s-]?\d{5}\b|\b\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/;
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const URL_PATTERN = /(https?:\/\/|www\.)[^\s/$.?#].[^\s]*|\b[a-zA-Z0-9-]+\.(com|in|org|net|co|io|me|ai)\b/i;
const SOCIAL_HANDLE_PATTERN = /(@[A-Za-z0-9_]{3,}|insta(gram)?\s*:\s*\w+|fb\s*:\s*\w+|telegram\s*:\s*\w+|snap(chat)?\s*:\s*\w+)/i;
const UPI_PATTERN = /[\w.-]+@(okhdfcbank|okaxis|oksbi|okicici|paytm|ybl|upi|apl)\b/i;

// Prohibited dowry / financial demand terms
const DOWRY_TERMS = [
  'dowry',
  'dahej',
  'demand',
  'cash demand',
  'car demand',
  'gold demand',
  'flat demand',
  'property demand',
  'heavy gift',
  'demanding',
];

export function validateContent(text?: string | null): ModerationResult {
  if (!text || !text.trim()) {
    return { isValid: true, issues: [] };
  }

  const issues: string[] = [];
  const normalized = text.toLowerCase();

  // 1. Phone number check
  if (PHONE_PATTERN.test(text)) {
    issues.push('Phone numbers are not allowed in public text fields for your privacy and safety.');
  }

  // 2. Email address check
  if (EMAIL_PATTERN.test(text)) {
    issues.push('Email addresses cannot be shared in bio or text fields.');
  }

  // 3. URLs and Links
  if (URL_PATTERN.test(text)) {
    issues.push('External web links and URLs are not permitted.');
  }

  // 4. Social handles
  if (SOCIAL_HANDLE_PATTERN.test(text)) {
    issues.push('Social media handles (Instagram, Facebook, Telegram, etc.) must not be shared here.');
  }

  // 5. UPI / Payment handles
  if (UPI_PATTERN.test(text)) {
    issues.push('Payment handles and UPI IDs are strictly prohibited.');
  }

  // 6. Dowry demands
  for (const term of DOWRY_TERMS) {
    if (normalized.includes(term)) {
      issues.push('Bandhanika strictly prohibits any mention or expectation of dowry, gifts, or financial demands.');
      break;
    }
  }

  return {
    isValid: issues.length === 0,
    issues,
  };
}
