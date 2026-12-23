import type { MessageKey } from './messages.ts';
import { cleanText, MAX_NAME } from './text.ts';

export const MAX_ACTIONS = 30;

/** An entry in the owner's editable list of corrective actions. */
export interface ActionOption {
  readonly id: string;
  readonly label: string;
}

/** Editable starting list. The owner can rename, remove or add actions. */
export const STARTER_ACTIONS: readonly string[] = [
  'Adjusted thermostat',
  'Moved food to another unit',
  'Discarded food',
  'Reheated',
  'Called for service',
  'Other',
];

/** Message keys for the starter actions, in the same order. They are stored in the device language when added. */
export const STARTER_ACTION_KEYS: readonly MessageKey[] = [
  'starter.action.thermostat', 'starter.action.moved', 'starter.action.discarded',
  'starter.action.reheated', 'starter.action.service', 'starter.action.other',
];

export function makeActionOption(input: ActionOption): ActionOption {
  return { id: cleanText(input.id, 80, 'noun.id', true), label: cleanText(input.label, MAX_NAME, 'noun.action', true) };
}
