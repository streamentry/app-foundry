import type { IconName } from '@foundry/icons';
import type { LineKind } from '../domain/types.ts';

export const KIND_ICON: Readonly<Record<LineKind, IconName>> = {
  cut: 'cut',
  byproduct: 'byproduct',
  waste: 'void',
};
