/** Customer text message and sms:/tel: links. Nothing is sent by the app: the messaging app opens with the text ready. */
import { estimateTotals } from './lines.ts';
import { formatCurrency } from './money.ts';
import { formatNumber, vehicleLabel } from './inspection.ts';
import type { EstimateLine, Inspection, Settings } from './types.ts';

/** Keeps digits and a leading plus. "(555) 010-0199" gives "5550100199". */
export function phoneDigits(phone: string): string {
  const trimmed = phone.trim();
  return (trimmed.startsWith('+') ? '+' : '') + trimmed.replace(/\D/g, '');
}

export function telUrl(phone: string): string | null {
  const digits = phoneDigits(phone);
  return /\d/.test(digits) ? `tel:${digits}` : null;
}

/** iOS separates the body with "&", Android with "?". */
export function smsUrl(phone: string, body: string, platform: 'ios' | 'android'): string {
  const digits = phoneDigits(phone);
  return `sms:${digits}${platform === 'ios' ? '&' : '?'}body=${encodeURIComponent(body)}`;
}

/** A short plain message with the estimate figures. It states the figures only, nothing about the car's condition. */
export function customerMessage(inspection: Inspection, lines: readonly EstimateLine[], settings: Settings, locale?: string): string {
  const t = estimateTotals(lines, inspection.taxBps);
  const m = (n: number) => formatCurrency(n, inspection.currency, locale);
  const who = settings.businessName ? `${settings.businessName}: ` : '';
  const parts = [`${who}estimate ${formatNumber(inspection.number)} for your ${vehicleLabel(inspection)}.`];
  parts.push(`Awaiting your decision: ${m(t.pending.total)} (${t.pending.count} ${t.pending.count === 1 ? 'item' : 'items'}).`);
  if (t.approved.count > 0) parts.push(`Approved so far: ${m(t.approved.total)}.`);
  if (inspection.taxBps > 0) parts.push('Totals include the tax rate on the estimate.');
  parts.push('Reply to approve or decline each item.');
  return parts.join(' ');
}
