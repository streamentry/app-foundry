import { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { deleteResult, saveResult } from '../src/data/repository';
import { errorText, formatValue, newId, parseFixed } from '../src/domain/index.ts';
import { savedAnnouncement } from '../src/domain/announce.ts';
import { lastResultOf, slipCheck, type SlipCheck } from '../src/domain/entry.ts';
import { t } from '../src/i18n';
import { useApp } from '../src/state/AppState';
import { Banner, Button, EmptyState, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { Chip, DateField, Field } from '../src/ui/fields';
import { dateText, valueText } from '../src/ui/format';
import { space, tabular, useLabTheme } from '../src/ui/theme';
import { useFormSave } from '../src/ui/useFormSave';

const SLIP_TEXT: Readonly<Record<SlipCheck, string>> = {
  tenfoldUp: t.slipTenfoldUp,
  tenfoldDown: t.slipTenfoldDown,
};

/** A result: test, date, value at the test's decimals, unit, lab and a note. Save, next test keeps the date for a printout. */
export default function ResultForm() {
  const { id, testId } = useLocalSearchParams<{ id?: string; testId?: string }>();
  const { records, tests, today, sep } = useApp();
  const { p } = useLabTheme();
  const existing = id ? records.results.find((r) => r.id === id) : undefined;
  const { error, setError, busy, save } = useFormSave();
  const [pickedTest, setPickedTest] = useState(existing?.testId ?? (testId && tests.some((x) => x.id === testId) ? testId : (tests[0]?.id ?? '')));
  const test = records.tests.find((x) => x.id === pickedTest);
  const [date, setDate] = useState(existing?.date ?? today);
  const [value, setValue] = useState(existing && test ? formatValue(existing.mantissa, test.decimals, sep) : '');
  const [unitEdit, setUnitEdit] = useState<string | null>(existing ? existing.unit : null);
  const [lab, setLab] = useState(existing?.lab ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [saved, setSaved] = useState<string | null>(null);
  const unit = unitEdit ?? test?.unit ?? '';

  const valueError = useMemo(() => {
    if (!test || !value.trim()) return null;
    try { parseFixed(value, test.decimals, sep); return null; } catch (e: unknown) { return errorText(e, t, t.checkValue); }
  }, [test, value, sep]);

  /** The value before this one: the latest of the test, leaving out the result being edited and anything after its date. */
  const previous = test ? lastResultOf(records.results, test.id, existing?.id, existing ? date : undefined) : undefined;
  const typed = test && valueError === null && value.trim() ? parseFixed(value, test.decimals, sep) : null;
  const slip = typed === null ? null : slipCheck(previous, typed, unit);

  const write = async () => {
    if (!test) throw new RangeError(t.addTestFirst);
    const mantissa = parseFixed(value, test.decimals, sep);
    await saveResult({ id: existing?.id ?? newId('r'), testId: test.id, date, mantissa, unit, lab, note });
    AccessibilityInfo.announceForAccessibility(savedAnnouncement(test.name, valueText(mantissa, test.decimals, sep), unit, dateText(date), t));
  };
  const submit = () => void save(write);
  const submitNext = () => void save(write, {
    then: () => {
      const here = tests.findIndex((x) => x.id === pickedTest);
      const next = tests[(here + 1) % tests.length];
      setSaved(t.savedLine(test?.name ?? t.result));
      setValue(''); setNote(''); setUnitEdit(null);
      if (next) setPickedTest(next.id);
    },
  });

  const remove = async () => {
    if (!existing) return;
    if (!(await confirm(t.deleteResultTitle, t.deleteResultMessage, t.deleteAction))) return;
    await save(async () => { await deleteResult(existing.id); });
  };

  if (tests.length === 0 || !test) {
    return (
      <Screen>
        <EmptyState icon="chart" title={t.addTestFirst}>
          <Button icon="add" label={t.addTest} accessibilityLabel={t.addTestSpoken} onPress={() => router.replace('/test-form')} />
        </EmptyState>
      </Screen>
    );
  }
  const footer = (
    <View>
      <Button icon="save" label={t.save} accessibilityLabel={t.saveResultSpoken} onPress={submit} disabled={busy || !value.trim() || valueError !== null} />
      {existing || tests.length < 2 ? null : (
        <Button kind="quiet" icon="chevronRight" label={t.saveNext} accessibilityLabel={t.saveNextSpoken} onPress={submitNext} disabled={busy || !value.trim() || valueError !== null} />
      )}
    </View>
  );
  return (
    <Screen footer={footer}>
      {saved ? <Banner text={saved} onDismiss={() => setSaved(null)} /> : null}
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {tests.length > 1 && !existing ? (
        <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={t.test}>
          {tests.map((x) => <Chip key={x.id} label={x.name} on={x.id === pickedTest} onPress={() => { setPickedTest(x.id); setUnitEdit(null); }} />)}
        </View>
      ) : null}
      <DateField label={t.date} value={date} onChange={(v) => v && setDate(v)} maximumDate={new Date()} />
      <Field label={t.valueLabel(test.decimals)} icon="number" value={value} onChangeText={(v) => { setSaved(null); setValue(v); }} keyboardType="decimal-pad" maxLength={14} autoFocus={!existing} error={valueError} placeholder={test.decimals ? `0${sep}${'0'.repeat(test.decimals)}` : '0'} />
      {previous || slip ? (
        <View style={styles.hintBlock}>
          {previous ? (
            <View style={styles.hintRow}>
              <Icon name="history" size={16} color={p.muted} />
              <Text style={[styles.hintText, tabular, { color: p.muted }]}>
                {t.lastValue(valueText(previous.mantissa, test.decimals, sep), previous.unit, dateText(previous.date))}
              </Text>
            </View>
          ) : null}
          {slip ? (
            <View style={styles.hintRow} accessibilityRole="text" accessibilityLiveRegion="polite">
              <Icon name="warning" size={16} color={p.outside} />
              <Text style={[styles.hintText, { color: p.outside }]}>{SLIP_TEXT[slip]}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <Field label={t.unit} icon="tag" value={unit} onChangeText={setUnitEdit} maxLength={20} autoCapitalize="none" autoCorrect={false} help={t.unitHelpResult} />
      <Field label={t.lab} icon="business" value={lab} onChangeText={setLab} maxLength={40} placeholder={t.optional} />
      <Field label={t.note} icon="note" value={note} onChangeText={setNote} maxLength={200} multiline placeholder={t.optional} />
      {existing ? <Button kind="danger" icon="delete" label={t.deleteResult} accessibilityLabel={t.deleteResultSpoken} onPress={() => void remove()} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginBottom: space.l },
  /** Pulls the hints up under the value field, which leaves a margin below itself. */
  hintBlock: { marginTop: -space.l, marginBottom: space.l, gap: 6 },
  hintRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hintText: { flex: 1, fontSize: 14, lineHeight: 20 },
});
