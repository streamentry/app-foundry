/**
 * CertOak dashboard counters: the spoken label for each summary number.
 * Pure functions only. No runtime imports.
 */

export type CounterKind = 'tracked' | 'attention' | 'endingSoon';

/** Returns e.g. '3 certifications tracked' or '1 cycle ending within 90 days'. */
export function counterSpoken(kind: CounterKind, n: number): string {
  const certs = n === 1 ? 'certification' : 'certifications';
  switch (kind) {
    case 'tracked':
      return `${n} ${certs} tracked`;
    case 'attention':
      return `${n} ${certs} behind or short`;
    case 'endingSoon':
      return `${n} ${n === 1 ? 'cycle' : 'cycles'} ending within 90 days`;
  }
}
