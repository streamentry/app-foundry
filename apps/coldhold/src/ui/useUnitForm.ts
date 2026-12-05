import { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { countReadings, deleteUnit, saveUnit } from '../data/repository.ts';
import { parseTempInput, toScale, type TempScale } from '../domain/temperature.ts';
import { showTenths } from './numbers.ts';
import { newId, plural } from '../domain/text.ts';
import { applySuggestion, DEFAULT_INTERVAL_HOURS, LIMIT_SUGGESTIONS, makeUnit, MAX_UNITS, type HoldUnit, type UnitKind } from '../domain/units.ts';
import { useHold } from '../state/AppState';
import { hapticSelection, hapticSuccess } from './haptics.ts';

const limitText = (tenthsC: number | null, scale: TempScale): string => (tenthsC === null ? '' : showTenths(toScale(tenthsC, scale)));

async function confirmDeleteUnit(existing: HoldUnit, refresh: () => Promise<void>, setError: (message: string) => void): Promise<void> {
  const count = await countReadings(existing.id);
  Alert.alert(
    `Delete ${existing.name}?`,
    `This also deletes ${plural(count, 'reading')} taken on it. This cannot be undone. Export or back up first if you may need them.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteUnit(existing.id);
            await refresh();
            router.dismissTo('/');
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This unit could not be deleted.');
          }
        },
      },
    ],
  );
}

/** State, suggestion chips, save and confirmed delete for the unit form. Limits are typed in the user's scale. */
export function useUnitForm(existing: HoldUnit | undefined, initialKind: UnitKind) {
  const { units, scale, refresh } = useHold();
  const [name, setName] = useState(existing?.name ?? '');
  const [kind, setKind] = useState<UnitKind>(existing?.kind ?? initialKind);
  const [min, setMin] = useState(limitText(existing?.minTenths ?? null, scale));
  const [max, setMax] = useState(limitText(existing?.maxTenths ?? null, scale));
  const [hours, setHours] = useState(String(existing?.intervalHours ?? DEFAULT_INTERVAL_HOURS));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const applyChip = (index: number) => {
    const s = LIMIT_SUGGESTIONS[index];
    if (!s) return;
    const { min: lo, max: hi } = applySuggestion(s, scale);
    hapticSelection();
    setKind(s.kind);
    setMin(limitText(lo, scale));
    setMax(limitText(hi, scale));
  };

  const save = async () => {
    setError(null);
    if (!existing && units.length >= MAX_UNITS) { setError(`ColdHold keeps up to ${MAX_UNITS} units.`); return; }
    try {
      setSaving(true);
      const interval = /^\d{1,2}$/.test(hours.trim()) ? Number(hours.trim()) : Number.NaN;
      await saveUnit(makeUnit({
        id: existing?.id ?? newId('unit'), name, kind, minTenths: parseTempInput(min, scale), maxTenths: parseTempInput(max, scale), intervalHours: interval,
      }));
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This unit could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => (existing ? confirmDeleteUnit(existing, refresh, setError) : Promise.resolve());

  return { scale, name, setName, kind, setKind, min, setMin, max, setMax, hours, setHours, error, setError, saving, applyChip, save, remove };
}
