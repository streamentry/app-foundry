import { Platform } from 'react-native';

/** Builds an sms: link. iOS separates the body with "&", Android with "?". The phone keeps only digits and a leading plus. */
export function smsUrl(phone: string, body: string, os: string = Platform.OS): string {
  const number = phone.replace(/[^\d+]/g, '');
  return `sms:${number}${os === 'ios' ? '&' : '?'}body=${encodeURIComponent(body)}`;
}
