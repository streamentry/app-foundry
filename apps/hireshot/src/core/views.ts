import type { IconName } from '@foundry/icons';

/** What a view shows. Meter and fuel views ask for a reading beside their picture. */
export type ViewKind = 'side' | 'panel' | 'meter' | 'fuel' | 'wear' | 'other';
export const VIEW_KINDS: readonly ViewKind[] = ['side', 'panel', 'meter', 'fuel', 'wear', 'other'];

export type ViewSeed = { readonly name: string; readonly kind: ViewKind };

/** One lap round the machine, then the cab. The left and right are the machine's. */
export const USUAL_VIEWS: readonly ViewSeed[] = [
  { name: 'Front', kind: 'side' },
  { name: 'Left side', kind: 'side' },
  { name: 'Rear', kind: 'side' },
  { name: 'Right side', kind: 'side' },
  { name: 'Controls', kind: 'panel' },
  { name: 'Hour meter', kind: 'meter' },
  { name: 'Fuel gauge', kind: 'fuel' },
  { name: 'Existing damage', kind: 'wear' },
];
export const MOST_VIEWS = 40;
export const FUEL_LEVELS = ['Empty', '1/4', '1/2', '3/4', 'Full'] as const;

export const takesReading = (kind: ViewKind): boolean => kind === 'meter' || kind === 'fuel';

export const VIEW_ICONS: Readonly<Record<ViewKind, IconName>> = {
  side: 'camera',
  panel: 'engine',
  meter: 'gauge',
  fuel: 'fuel',
  wear: 'warning',
  other: 'photo',
};
export const sameName = (a: string, b: string): boolean =>
  a.trim().toLowerCase() === b.trim().toLowerCase();
