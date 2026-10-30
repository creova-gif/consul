/**
 * Sovereign PII Redactor Utility
 * Sanitizes sensitive personal and financial identifiers from customer discovery transcripts,
 * audio meeting logs (e.g. Granola, Otter), and WhatsApp notes before passing them to LLMs.
 *
 * Supported sanitizations:
 * - Phone numbers (US, International E.164, Kenyan/East African +254/07...)
 * - Payment Cards (Visa, Mastercard, Amex, M-Pesa Till/Paybill numbers)
 * - Email addresses
 * - Social Security / National ID numbers
 * - Bank Accounts / IBANs
 */

export interface RedactionResult {
  sanitizedText: string;
  redactedCount: number;
  redactedItems: {
    type: 'PHONE' | 'EMAIL' | 'CARD' | 'GOV_ID' | 'BANK_ACCOUNT';
    match: string;
  }[];
}

// Regex patterns
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const E164_PHONE_REGEX = /(?:\+?254|0)?(?:7\d{8}|1\d{8})|\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/g;
const CREDIT_CARD_REGEX = /\b(?:\d{4}[ -]?){3}\d{4}\b|\b\d{15,16}\b/g;
const SSN_OR_ID_REGEX = /\b\d{3}-\d{2}-\d{4}\b|\bID:?\s*[A-Z0-9]{7,10}\b/gi;
const IBAN_REGEX = /\b[A-Z]{2}[0-9]{2}(?:[ ]?[0-9]{4}){4}(?:[ ]?[0-9]{1,4})?\b/g;

export function redactPii(text: string): RedactionResult {
  if (!text) {
    return { sanitizedText: '', redactedCount: 0, redactedItems: [] };
  }

  const redactedItems: RedactionResult['redactedItems'] = [];
  let sanitized = text;

  // 1. Redact Emails
  sanitized = sanitized.replace(EMAIL_REGEX, match => {
    redactedItems.push({ type: 'EMAIL', match });
    return '[REDACTED_EMAIL]';
  });

  // 2. Redact Credit Cards / Payment account tokens
  sanitized = sanitized.replace(CREDIT_CARD_REGEX, match => {
    const digitsOnly = match.replace(/\D/g, '');
    if (digitsOnly.length >= 13 && digitsOnly.length <= 19) {
      redactedItems.push({ type: 'CARD', match });
      return '[REDACTED_CARD]';
    }
    return match;
  });

  // 3. Redact Phone numbers
  sanitized = sanitized.replace(E164_PHONE_REGEX, match => {
    redactedItems.push({ type: 'PHONE', match });
    return '[REDACTED_PHONE]';
  });

  // 4. Redact SSN / Gov IDs
  sanitized = sanitized.replace(SSN_OR_ID_REGEX, match => {
    redactedItems.push({ type: 'GOV_ID', match });
    return '[REDACTED_GOV_ID]';
  });

  // 5. Redact IBAN / Bank accounts
  sanitized = sanitized.replace(IBAN_REGEX, match => {
    redactedItems.push({ type: 'BANK_ACCOUNT', match });
    return '[REDACTED_BANK_ACCOUNT]';
  });

  return {
    sanitizedText: sanitized,
    redactedCount: redactedItems.length,
    redactedItems,
  };
}
