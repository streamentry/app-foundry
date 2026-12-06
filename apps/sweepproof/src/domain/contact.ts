/** Builders for sms:, tel: and mailto: links. Pure so they can be tested; Linking opens them. */

/** Keeps only digits and a leading plus. Returns '' when nothing dialable is left. */
export function dialable(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 0) return '';
  return `${trimmed.startsWith('+') ? '+' : ''}${digits}`;
}

export function telUrl(phone: string): string | null {
  const n = dialable(phone);
  return n ? `tel:${n}` : null;
}

export function smsUrl(phone: string, body: string): string {
  const n = dialable(phone);
  return `sms:${n}?body=${encodeURIComponent(body)}`;
}

export function mailUrl(address: string, subject: string, body: string): string {
  return `mailto:${encodeURIComponent(address.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
