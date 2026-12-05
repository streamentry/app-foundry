import { router } from 'expo-router';

interface Pending {
  readonly initial: readonly string[];
  readonly multiple: boolean;
  readonly resolve: (picked: string[] | null) => void;
}

let pending: Pending | null = null;

/** Opens the place picker and resolves with the chosen codes, or null if it is dismissed. One picker at a time. */
export function pickPlaces(initial: readonly string[], multiple: boolean): Promise<string[] | null> {
  pending?.resolve(null);
  return new Promise<string[] | null>((resolve) => {
    pending = { initial, multiple, resolve };
    router.push('/place-picker');
  });
}

export const peekPicker = (): Pending | null => pending;

/** Resolves the open picker. Safe to call twice. */
export function finishPick(picked: string[] | null): void {
  const current = pending;
  pending = null;
  current?.resolve(picked);
}
