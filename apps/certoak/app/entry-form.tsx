import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { deleteEntry, saveEntry } from '../src/data/repository';
import {
  CATEGORIES, CATEGORY_LABELS, creditsText, dateKey, daysBetween, ENTRY_STATUS_LABELS, ENTRY_STATUSES, inCycle, makeEntry, newId,
  openCycle, parseCredits, repeatDraft, type Category, type EntryStatus,
} from '../src/domain/certs';
import { CREDIT_PRESETS, recentActivities, stepCreditsText, type RecentActivity } from '../src/domain/entryInput';
import { review } from '../src/review';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Choice, DateField, Field, IconButton, Screen } from '../src/ui/components';
import { hapticSelection, hapticSuccess } from '../src/ui/haptics';
import { fonts, MIN_TARGET, space, tabular, useOakTheme } from '../src/ui/theme';

/** Parses the credits text for display only; malformed text is "not selected" rather than an error. */
function quartersOrNull(text: string): number | null {
  try {
    return parseCredits(text);
  } catch {
    return null;
  }
}

export default function EntryForm() {
  const { certId, id, from } = useLocalSearchParams<{ certId: string; id?: string; from?: string }>();
  const { certs, cycles, entries, refresh } = useRecords();
  const cert = certs.find((c) => c.id === certId);
  const existing = id ? entries.find((e) => e.id === id) : undefined;
  const cycle = existing ? cycles.find((c) => c.id === existing.cycleId) : cert ? openCycle(cert.id, cycles) : null;
  const today = dateKey(new Date());
  const source = !existing && from ? entries.find((e) => e.id === from) : undefined;
  const draft = source ? repeatDraft(source, today) : null;

  const [date, setDate] = useState<string | null>(existing?.date ?? draft?.date ?? today);
  const [title, setTitle] = useState(existing?.title ?? draft?.title ?? '');
  const [provider, setProvider] = useState(existing?.provider ?? draft?.provider ?? '');
  const [category, setCategory] = useState<Category>(existing?.category ?? draft?.category ?? 'training');
  const [credits, setCredits] = useState(existing ? creditsText(existing.quarters) : draft ? creditsText(draft.quarters) : '');
  const [evidence, setEvidence] = useState(existing?.evidence ?? draft?.evidence ?? '');
  const [note, setNote] = useState(existing?.note ?? draft?.note ?? '');
  const [status, setStatus] = useState<EntryStatus>(existing?.status ?? draft?.status ?? 'logged');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { p } = useOakTheme();

  const applyRecent = (activity: RecentActivity) => {
    hapticSelection();
    setTitle(activity.title);
    setProvider(activity.provider);
    setCategory(activity.category);
  };

  if (!cert || !cycle) {
    return (
      <Screen>
        <Body>This certification or cycle is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const outside = date !== null && !inCycle(cycle, date);
  const suggestions = !existing && !draft && title.trim() === '' ? recentActivities(entries, cert.id) : [];
  const selectedQuarters = quartersOrNull(credits);

  const save = async () => {
    setError(null);
    if (!date) { setError('Choose the date of the activity.'); return; }
    if (daysBetween(today, date) > 0) { setError('Log activities once they have happened. The date cannot be in the future.'); return; }
    try {
      const quarters = parseCredits(credits);
      if (quarters === null) { setError('Enter the credits for this activity, e.g. 1.5.'); return; }
      setSaving(true);
      const entry = makeEntry({
        id: existing?.id ?? newId('cr'), certId: cert.id, cycleId: cycle.id, date, title, provider, category,
        quarters, evidence, note, status,
      });
      await saveEntry(entry);
      hapticSuccess();
      if (!existing) review.completed();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This entry could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete this entry?', `“${existing.title}” on ${existing.date} (${creditsText(existing.quarters)} credits) will be removed. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            await deleteEntry(existing.id);
            await refresh();
            router.back();
          } catch (e: unknown) {
            setError(e instanceof Error ? e.message : 'This entry could not be deleted.');
          }
        },
      },
    ]);
  };

  return (
    <Screen footer={<Button icon={existing ? 'save' : 'add'} label={existing ? 'Save' : 'Log credits'} accessibilityLabel={existing ? 'Save changes' : 'Log credits'} onPress={save} disabled={saving} />}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Body muted>{`${cert.name} · cycle ${cycle.start} – ${cycle.end}`}</Body>
      <DateField label="Date of activity" value={date} onChange={setDate} maximumDate={new Date()} />
      {outside ? <Banner text="Outside the cycle: kept in the ledger, not counted." /> : null}
      <Field label="Activity" value={title} onChangeText={setTitle} placeholder="Course, session or talk title" maxLength={80} autoFocus={!existing} />
      {suggestions.length > 0 ? (
        <View style={styles.suggest}>
          <Text style={[styles.suggestLabel, { color: p.muted }]}>Recent</Text>
          <View style={styles.suggestWrap}>
            {suggestions.map((s) => (
              <Pressable
                key={`${s.title}|${s.provider}`}
                accessibilityRole="button"
                accessibilityLabel={`Use ${s.title}${s.provider ? `, ${s.provider}` : ''}`}
                onPress={() => applyRecent(s)}
                style={[styles.chip, styles.suggestChip, { borderColor: p.rule, backgroundColor: p.panel }]}
              >
                <Icon name="history" size={14} color={p.signal} />
                <Text numberOfLines={1} style={[styles.suggestText, { color: p.ink }]}>
                  {s.provider ? `${s.title} · ${s.provider}` : s.title}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <Field label="Provider" value={provider} onChangeText={setProvider} placeholder="Optional" maxLength={80} />
      <Choice label="Category" options={CATEGORIES} labels={CATEGORY_LABELS} value={category} onChange={setCategory} />
      <Field
        label="Credits"
        value={credits}
        onChangeText={setCredits}
        keyboardType="decimal-pad"
        placeholder="e.g. 1.5"
        help="Steps of 0.25, as your issuer's rules give it."
        maxLength={7}
      />
      <View style={styles.creditRow}>
        <IconButton icon="decrement" label="Remove a quarter credit" onPress={() => setCredits((c) => stepCreditsText(c, -1))} />
        <View style={styles.wrap}>
          {CREDIT_PRESETS.map((preset) => {
            const text = creditsText(preset);
            const selected = selectedQuarters === preset;
            return (
              <Pressable
                key={preset}
                accessibilityRole="button"
                accessibilityLabel={`${text} ${text === '1' ? 'credit' : 'credits'}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  if (!selected) hapticSelection();
                  setCredits(text);
                }}
                style={[styles.chip, styles.presetChip, { borderColor: selected ? p.ink : p.rule, backgroundColor: selected ? p.ink : p.panel }]}
              >
                <Text style={[styles.chipText, tabular, { color: selected ? p.canvas : p.ink }]}>{text}</Text>
              </Pressable>
            );
          })}
        </View>
        <IconButton icon="increment" label="Add a quarter credit" onPress={() => setCredits((c) => stepCreditsText(c, 1))} />
      </View>
      <Field label="Evidence" value={evidence} onChangeText={setEvidence} placeholder="Certificate number, link or file name"
        help="Where your proof is kept. No files stored." maxLength={300} autoCapitalize="none" autoCorrect={false} />
      <Choice label="Status (your own note)" options={ENTRY_STATUSES} labels={ENTRY_STATUS_LABELS} value={status} onChange={setStatus}
        help="Only the issuer can accept credits." />
      <Field label="Note" value={note} onChangeText={setNote} placeholder="Topics covered, domain, audit notes…" multiline maxLength={500} />
      {existing && openCycle(cert.id, cycles) ? (
        <Button kind="quiet" icon="history" label="Log again" accessibilityLabel="Log this activity again today"
          hint="Opens a new entry with the same title, provider, category and credits"
          onPress={() => router.replace({ pathname: '/entry-form', params: { certId: cert.id, from: existing.id } })} />
      ) : null}
      {existing ? <Button kind="danger" icon="delete" label="Delete entry" accessibilityLabel="Delete this entry" onPress={remove} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: space.s, justifyContent: 'center' },
  creditRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.l },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderRadius: 3 },
  presetChip: { minWidth: MIN_TARGET, paddingHorizontal: space.s },
  chipText: { fontFamily: fonts.figure, fontSize: 15, fontWeight: '600' },
  suggest: { marginBottom: space.l },
  suggestWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  suggestLabel: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 1.2, marginBottom: space.s },
  suggestChip: { flexDirection: 'row', gap: space.xs, maxWidth: '100%', paddingHorizontal: space.m, flexShrink: 1 },
  suggestText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', flexShrink: 1 },
});
