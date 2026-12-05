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

export function makeActionOption(input: ActionOption): ActionOption {
  return { id: cleanText(input.id, 80, 'Action id', true), label: cleanText(input.label, MAX_NAME, 'Action', true) };
}
