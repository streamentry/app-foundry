import { useState } from 'react';
import { cleanInitials } from '../../domain/text.ts';
import { errorText } from '../../i18n';
import { useHold } from '../../state/AppState';

/** The signer's initials on a sheet: starts with the last ones used here, and explains itself on the field when they are missing. */
export function useInitials() {
  const { initials: saved, setInitials: save } = useHold();
  const [value, setValue] = useState(saved);
  const [error, setError] = useState<string | null>(null);
  const change = (next: string) => { setError(null); setValue(next); };
  /** True when the field can sign a record; otherwise shows why not. */
  const check = (): boolean => {
    try {
      cleanInitials(value);
      return true;
    } catch (e: unknown) {
      setError(errorText(e, 'err.initialsRequired'));
      return false;
    }
  };
  const remember = async (used: string) => { if (used !== saved) await save(used); };
  return { value, change, error, check, remember };
}
export type InitialsField = ReturnType<typeof useInitials>;
