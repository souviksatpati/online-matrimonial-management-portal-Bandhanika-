/**
 * Server-Side Content Moderation Rules for Bandhanika (PRD §4.5, §16 Rule 23 & 29)
 * - Blocks phone numbers, emails, URLs, social handles, UPI IDs
 * - Blocks dowry demands or financial demand terms
 * - Blocks Aadhaar / passport-like 12-digit ID numbers in free text
 */

export interface ModerationResult {
  isValid: boolean;
  issues: string[];
}

const PHONE_PATTERN = /(\+?91[\s-]?)?[6-9]\d{9}|\b\d{5}[\s-]?\d{5}\b|\b\d{3}[\s-]?\d{3}[\s-]?\d{4}\b/;
const EMAIL_PATTERN = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const URL_PATTERN = /(https?:\/\/|www\.)[^\s/$.?#].[^\s]*|\b[a-zA-Z0-9-]+\.(com|in|org|net|co|io|me|ai)\b/i;
const SOCIAL_HANDLE_PATTERN = /(@[A-Za-z0-9_]{3,}|insta(gram)?\s*:\s*\w+|fb\s*:\s*\w+|telegram\s*:\s*\w+|snap(chat)?\s*:\s*\w+)/i;
const UPI_PATTERN = /[\w.-]+@(okhdfcbank|okaxis|oksbi|okicici|paytm|ybl|upi|apl)\b/i;
const AADHAAR_PATTERN = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;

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

  if (PHONE_PATTERN.test(text)) {
    issues.push('Phone numbers are not allowed in profile text fields for your privacy and safety.');
  }

  if (EMAIL_PATTERN.test(text)) {
    issues.push('Email addresses cannot be shared in bio or text fields.');
  }

  if (URL_PATTERN.test(text)) {
    issues.push('External web links and URLs are not permitted.');
  }

  if (SOCIAL_HANDLE_PATTERN.test(text)) {
    issues.push('Social media handles (Instagram, Facebook, Telegram, etc.) must not be shared here.');
  }

  if (UPI_PATTERN.test(text)) {
    issues.push('Payment handles and UPI IDs are strictly prohibited.');
  }

  if (AADHAAR_PATTERN.test(text)) {
    issues.push('Identity document numbers (such as Aadhaar) must never be entered in profile text.');
  }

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
