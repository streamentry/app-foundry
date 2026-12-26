import { Icon } from '@foundry/icons';
import { useLocalSearchParams } from 'expo-router';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import { saveNewEntry, updateEntry } from '../src/data/repository';
import { formatEntryRef, KIND_LABELS, newEntryId, parseEntryForm, savedAnnouncement, type EntryKind } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, Screen } from '../src/ui/components';
import { Chip, DateField, Field } from '../src/ui/fields';
import { EntryPreview } from '../src/ui/EntryPreview';
import { Keypad } from '../src/ui/Keypad';
import { rateChoices, TaxPicker } from '../src/ui/TaxPicker';
import { startingEntry, useEntryDraft } from '../src/ui/useEntryDraft';
import { useFormSave } from '../src/ui/useFormSave';
import { useDiscardGuard } from '../src/ui/useDiscardGuard';
import { CategoryChips } from '../src/ui/CategoryChips';
import { space, useLedgerTheme } from '../src/ui/theme';

/** Adds, edits, adjusts or repeats an entry. The keypad comes first so a typical entry takes a few taps. */
export default function EntryForm() {
  const params = useLocalSearchParams<{ id?: string; adjusts?: string; repeat?: string }>();
  const { records, today, sep, markFresh } = useApp();
  const { p } = useLedgerTheme();
  const editing = Boolean(params.id);
  const base = startingEntry(records, params, today);
  const repeatSource = params.repeat ? records.entries.find((e) => e.id === params.repeat) ?? null : null;
  const form = useEntryDraft({ base, repeatOf: repeatSource, rates: records.rates, categories: records.categories, entries: records.entries, today, sep });
  const { draft } = form;
  const currency = records.settings.currency;
  const allowLeave = useDiscardGuard(form.changed);
  const { error, setError, busy, save } = useFormSave(allowLeave);

  if ((editing || params.adjusts) && !base) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;
  if (params.repeat && !repeatSource) return <Screen><Body>This entry is no longer in your records.</Body></Screen>;

  const submit = () => void save(async () => {
    const entry = parseEntryForm(draft, { id: editing && base ? base.id : newEntryId(), number: base?.number ?? 1, adjustsId: base?.adjustsId ?? null }, records.categories);
    if (editing) await updateEntry(entry);
    else markFresh((await saveNewEntry(entry)).id);
    AccessibilityInfo.announceForAccessibility(savedAnnouncement(entry, editing ? 'edit' : params.adjusts ? 'adjust' : 'new', currency));
  });
  const kinds: readonly EntryKind[] = ['income', 'expense'];
  const choices = rateChoices(records.rates, sep, base?.taxBps ?? null);
  const label = editing ? 'Save changes' : params.adjusts ? 'Save adjustment' : 'Save entry';

  return (
    <Screen footer={<Button icon="save" label="Save" accessibilityLabel={label} onPress={submit} disabled={busy} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {params.adjusts && base ? <Body muted>Adds a new line that points at the original. The original is not changed.</Body> : null}
      {!editing && !params.adjusts && form.filledFrom ? (
        <View style={styles.hint}>
          <Icon name="history" size={14} color={p.muted} />
          <Text style={[styles.hintText, { color: p.muted }]}>{`From your last ${form.filledFrom}`}</Text>
        </View>
      ) : null}
      {repeatSource ? (
        <View style={styles.hint}>
          <Icon name="history" size={14} color={p.muted} />
          <Text style={[styles.hintText, { color: p.muted }]}>{`Repeating ${formatEntryRef(repeatSource.number)}`}</Text>
        </View>
      ) : null}
      <View accessibilityRole="radiogroup" accessibilityLabel="Kind" style={styles.kinds}>
        {kinds.map((k) => <Chip key={k} icon={k === 'income' ? 'addCircle' : 'coins'} label={KIND_LABELS[k]} on={draft.kind === k} onPress={() => form.setKind(k)} />)}
      </View>
      <Keypad text={draft.amountText} sep={sep} currency={currency} onKey={form.key} />
      <Field label="Description" icon="receipt" value={draft.description} onChangeText={(description) => form.patch({ description })} maxLength={80} placeholder="What it was for" />
      <CategoryChips categories={records.categories} value={draft.categoryId} onChange={form.setCategory} />
      <TaxPicker choices={choices} rateKey={draft.rateKey} onRate={form.setRate} mode={draft.taxMode} onMode={form.setTaxMode} />
      {form.preview ? <EntryPreview amounts={form.preview.amounts} entry={{ amountMinor: form.preview.amountMinor, taxBps: draft.taxBps, taxMode: draft.taxMode }} currency={currency} /> : null}
      <DateField label="Date" value={draft.date} onChange={(date) => form.patch({ date })} />
      <Field label="Payment method" icon="card" value={draft.method} onChangeText={form.setMethod} maxLength={30} placeholder="Cash, card, transfer" />
      <Field label="Note" icon="note" value={draft.note} onChangeText={(note) => form.patch({ note })} multiline maxLength={300} help="Leave out account numbers and personal details." />
      <Text style={[styles.foot, { color: p.muted }]}>Amounts are stored in whole cents.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: space.s },
  hintText: { fontSize: 13 },
  kinds: { flexDirection: 'row', gap: space.s, marginBottom: space.l },
  foot: { fontSize: 13, textAlign: 'center' },
});
