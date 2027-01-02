import { useState } from 'react';
import { saveReading } from '../../data/repository.ts';
import { buildReading, classify, defaultRecheckOf, isOut, type Reading, type ReadingStatus } from '../../domain/readings.ts';
import { prefillRecord, startText, type RouteParam } from '../../domain/prefill.ts';
import { parseEntry } from '../../domain/temperature.ts';
import { newId } from '../../domain/text.ts';
import type { HoldUnit } from '../../domain/units.ts';
import { errorText } from '../../i18n';
import { cancelRecheckFor } from '../../services/reminders.ts';
import { useHold } from '../../state/AppState';
import { hapticSuccess } from '../haptics.ts';
import { useCount } from '../useCount.ts';
import { useInitials } from './useInitials.ts';

/** State and save logic of the record sheet. The corrective-action rule is enforced by buildReading, not just the button. */
export function useRecordForm(unit: HoldUnit, params: { readonly c?: RouteParam; readonly action?: RouteParam }) {
  const { latest, actions, scale, refresh } = useHold();
  const count = useCount();
  // The reading being rechecked is fixed when the sheet opens, so a refresh cannot swap it mid-entry.
  const [last] = useState<Reading | null>(() => latest.get(unit.id) ?? null);
  const [prefill] = useState(() => prefillRecord(params, scale));
  const [text, setText] = useState(prefill.text || startText(unit, scale));
  const initials = useInitials();
  const [pickedAction, setActionId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const actionId = pickedAction ?? (prefill.actionIndex === null ? null : actions[prefill.actionIndex]?.id ?? null);
  const tenths = parseEntry(text, scale);
  const status: ReadingStatus | null = tenths === null ? null : classify(tenths, unit.minTenths, unit.maxTenths);

  /** Saves and returns the reading, or shows why it could not be saved and returns null. */
  const save = async (): Promise<Reading | null> => {
    if (tenths === null || saving) return null;
    setError(null);
    if (!initials.check()) return null;
    setSaving(true);
    try {
      const recheckOf = defaultRecheckOf(last);
      const action = actions.find((a) => a.id === actionId)?.label ?? '';
      const reading = buildReading({ id: newId('rd'), unit, tenths, initials: initials.value, now: Date.now(), action, note, recheckOf });
      await saveReading(reading);
      count('reading_saved');
      await initials.remember(reading.initials);
      if (recheckOf) await cancelRecheckFor(recheckOf);
      hapticSuccess();
      await refresh();
      return reading;
    } catch (e: unknown) {
      setError(errorText(e, 'err.saveReading'));
      return null;
    } finally {
      setSaving(false);
    }
  };

  return {
    scale, actions, last, text, setText, initials, actionId, setActionId, note, setNote, error, setError,
    saving, tenths, status, out: status !== null && isOut(status), startsOnAction: prefill.actionIndex !== null, save,
  };
}
export type RecordForm = ReturnType<typeof useRecordForm>;
