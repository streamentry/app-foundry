import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { saveReading } from '../data/repository.ts';
import { buildReading, classify, defaultRecheckOf, isOut, type Reading, type ReadingStatus } from '../domain/readings.ts';
import { parseTempInput, type TempScale } from '../domain/temperature.ts';
import { newId } from '../domain/text.ts';
import type { HoldUnit } from '../domain/units.ts';
import { cancelRecheckFor } from '../services/reminders.ts';
import { useHold } from '../state/AppState';
import { hapticSuccess } from './haptics.ts';

function parseOrNull(text: string, scale: TempScale): number | null {
  try { return parseTempInput(text, scale); } catch { return null; }
}

/** State and save logic of the record sheet. The corrective-action rule is enforced by buildReading, not just the button. */
export function useRecordForm(unit: HoldUnit | undefined) {
  const { latest, actions, scale, initials: savedInitials, setInitials, refresh } = useHold();
  const last = unit ? latest.get(unit.id) ?? null : null;
  const recheckOf = defaultRecheckOf(last);
  const [text, setText] = useState('');
  const [initials, setInitialsText] = useState(savedInitials);
  const [actionId, setActionId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Reading | null>(null);

  const tenths = useMemo(() => parseOrNull(text, scale), [text, scale]);
  const status: ReadingStatus | null = unit && tenths !== null ? classify(tenths, unit.minTenths, unit.maxTenths) : null;
  const out = status !== null && isOut(status);
  const action = actions.find((a) => a.id === actionId)?.label ?? '';
  const ready = tenths !== null && initials.trim() !== '' && (!out || action !== '');

  const save = async () => {
    if (!unit || tenths === null) return;
    setError(null);
    setSaving(true);
    try {
      const reading = buildReading({ id: newId('rd'), unit, tenths, initials, now: Date.now(), action, note, recheckOf });
      await saveReading(reading);
      if (reading.initials !== savedInitials) await setInitials(reading.initials);
      if (recheckOf) await cancelRecheckFor(recheckOf);
      hapticSuccess();
      await refresh();
      if (isOut(reading.status)) setSaved(reading); else router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This reading could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return {
    last, text, setText, initials, setInitialsText, actionId, setActionId, note, setNote, error, setError,
    saving, saved, tenths, status, out, action, ready, save,
  };
}
