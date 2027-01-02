import { useState } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { countReadings, deleteUnit, saveUnit } from '../data/repository.ts';
import { freeName, PRESET_KEYS, PRESET_KIND, presetOf, presetSuggestion, type Preset } from '../domain/presets.ts';
import { editedLimit, MAX_TENTHS_C, MIN_TENTHS_C, parseTempInput, toScale, type TempScale } from '../domain/temperature.ts';
import { newId } from '../domain/text.ts';
import { applySuggestion, DEFAULT_INTERVAL_HOURS, hasLimits, makeUnit, MAX_UNITS, type HoldUnit } from '../domain/units.ts';
import { errorText, t, tn } from '../i18n';
import { dropRechecks } from '../services/reminders.ts';
import { useHold } from '../state/AppState';
import { hapticSelection, hapticSuccess } from './haptics.ts';
import { limitEntry, showTenths } from './numbers.ts';
import { useCount } from './useCount.ts';

/** One whole degree up or down in the reader's scale, kept inside the thermometer range. */
function nudged(text: string, by: 1 | -1, scale: TempScale, fallback: number): string {
  let current: number;
  try { current = toScale(parseTempInput(text, scale) ?? fallback, scale); } catch { current = toScale(fallback, scale); }
  const next = text === '' ? current : current + by * 10;
  return showTenths(Math.min(toScale(MAX_TENTHS_C, scale), Math.max(toScale(MIN_TENTHS_C, scale), next)));
}

async function confirmDeleteUnit(existing: HoldUnit, refresh: () => Promise<void>, setError: (message: string) => void): Promise<void> {
  const count = await countReadings(existing.id);
  Alert.alert(
    t('list.removeTitle', { label: existing.name }),
    tn('unitForm.deleteMessage', count),
    [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'), style: 'destructive', onPress: async () => {
          try {
            await deleteUnit(existing.id);
            await dropRechecks(existing.id);
            await refresh();
            router.dismissTo('/');
          } catch (e: unknown) {
            setError(errorText(e, 'err.generic'));
          }
        },
      },
    ],
  );
}

/** State, reference limits, save and confirmed delete for the unit form. Limits are typed in the reader's scale. */
export function useUnitForm(existing: HoldUnit | undefined) {
  const { units, scale, refresh } = useHold();
  const count = useCount();
  const [preset, setPreset] = useState<Preset | null>(existing ? presetOf(existing) : null);
  const [name, setName] = useState(existing?.name ?? '');
  const [min, setMin] = useState(limitEntry(existing?.minTenths ?? null, scale));
  const [max, setMax] = useState(limitEntry(existing?.maxTenths ?? null, scale));
  const [hours, setHours] = useState(existing?.intervalHours ?? DEFAULT_INTERVAL_HOURS);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /** Picks the type and fills its reference limits, unless this is a saved unit that already has its own. */
  const choosePreset = (next: Preset) => {
    setPreset(next);
    if (existing && hasLimits(existing) && next === presetOf(existing)) {
      setMin(limitEntry(existing.minTenths, scale));
      setMax(limitEntry(existing.maxTenths, scale));
      return;
    }
    const { min: lo, max: hi } = applySuggestion(presetSuggestion(next), scale);
    setMin(limitEntry(lo, scale));
    setMax(limitEntry(hi, scale));
  };
  const step = (side: 'min' | 'max', by: 1 | -1) => {
    const reference = preset ? applySuggestion(presetSuggestion(preset), scale) : { min: null, max: null };
    const start = reference[side] ?? reference[side === 'min' ? 'max' : 'min'] ?? 0;
    hapticSelection();
    if (side === 'min') setMin(nudged(min, by, scale, start)); else setMax(nudged(max, by, scale, start));
  };

  /** Used when the name is left empty: the type, numbered if that name is taken. */
  const suggestedName = preset ? freeName(t(PRESET_KEYS[preset]), units.map((u) => u.name)) : '';

  const save = async () => {
    setError(null);
    if (!existing && units.length >= MAX_UNITS) { setError(t('err.maxUnits', { max: MAX_UNITS })); return; }
    if (preset === null) { setError(t('unitForm.pickType')); return; }
    try {
      setSaving(true);
      await saveUnit(makeUnit({
        id: existing?.id ?? newId('unit'), name: name.trim() === '' && !existing ? suggestedName : name, kind: PRESET_KIND[preset], intervalHours: hours,
        minTenths: editedLimit(existing?.minTenths ?? null, min, scale), maxTenths: editedLimit(existing?.maxTenths ?? null, max, scale),
      }));
      if (!existing) count('unit_added');
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(errorText(e, 'err.saveUnit'));
    } finally {
      setSaving(false);
    }
  };

  const remove = () => (existing ? confirmDeleteUnit(existing, refresh, setError) : Promise.resolve());

  return { scale, preset, choosePreset, suggestedName, name, setName, min, setMin, max, setMax, step, hours, setHours, error, setError, saving, save, remove };
}
