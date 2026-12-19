import { useMemo, useState } from 'react';
import { AccessibilityInfo, Alert, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { addDays, dayKey, daysBetween } from '../src/dates.ts';
import { amountText, CATEGORIES, CATEGORY_LABEL, currencyOf, makeExpense, MAX_NOTE, parseAmount, type Category } from '../src/domain';
import { deletedMessage, savedMessage } from '../src/announce';
import { CATEGORY_ICON, dayLabel } from '../src/format';
import { hapticSuccess } from '../src/haptics';
import { demoOn } from '../src/demo';
import { recentPicks, type Pick } from '../src/recent';
import { RecentPicks } from '../src/RecentPicks';
import { addExpense, getExpenses, removeExpense, updateExpense, useStore } from '../src/store';
import { display, numeric, useTone } from '../src/theme';
import { Button, Chip, COLUMN, Section, Stepper } from '../src/ui';

const newId = () => 'e-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export default function AddExpense() {
  const t = useTone();
  const router = useRouter();
  const { expenses, settings } = useStore();
  const cur = currencyOf(settings.currency);
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const existing = editId ? getExpenses().find((e) => e.id === editId) : undefined;
  const today = dayKey(new Date());
  const [amount, setAmount] = useState(existing ? amountText(existing.minor, cur) : demoOn() ? '12.50' : '');
  const [category, setCategory] = useState<Category>(existing?.category ?? 'food');
  const [back, setBack] = useState(existing ? Math.max(0, daysBetween(existing.day, today)) : 0);
  const [note, setNote] = useState(existing?.note ?? (demoOn() ? 'Lunch with Sam' : ''));
  const [error, setError] = useState<string | null>(null);

  const picks = useMemo(() => (editId ? [] : recentPicks(expenses)), [editId, expenses]);
  const applyPick = (p: Pick) => { setAmount(amountText(p.minor, cur)); setCategory(p.category); setNote(p.note); setError(null); };

  const minor = parseAmount(amount, cur);
  const save = () => {
    if (minor === null) { setError(`Enter an amount like ${cur.decimals ? '12.50' : '1200'}.`); return; }
    try {
      const e = makeExpense(existing?.id ?? newId(), addDays(today, -back), minor, category, note);
      if (existing) updateExpense(e);
      else if (!addExpense(e)) { setError('Spendbook holds up to 20,000 expenses. Export and delete old ones first.'); return; }
      hapticSuccess();
      AccessibilityInfo.announceForAccessibility(savedMessage(e, cur, today, Boolean(existing)));
      router.back();
    } catch (err) {
      setError(err instanceof RangeError ? err.message : 'Could not save this expense.');
    }
  };
  const confirmDelete = () => {
    if (!existing) return;
    Alert.alert('Delete this expense?', 'You can undo it for 10 seconds.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => {
        removeExpense(existing.id);
        // Android reads the undo bar's live region; iOS needs the announcement.
        if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(deletedMessage(1));
        router.back();
      } },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 20, gap: 24 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: existing ? 'Edit expense' : 'New expense' }} />
      <View style={{ backgroundColor: t.card, borderRadius: 24, borderWidth: 1, borderColor: t.line, paddingHorizontal: 20, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: t.muted, fontSize: 34, fontWeight: '600', ...numeric }}>{cur.symbol}</Text>
        <TextInput value={amount} onChangeText={(v) => { setAmount(v); setError(null); }} placeholder={cur.decimals ? '0.00' : '0'} placeholderTextColor={t.muted}
          keyboardType={cur.decimals ? 'decimal-pad' : 'number-pad'} autoFocus={!existing} maxLength={14} returnKeyType="done" accessibilityLabel={`Amount in ${cur.name}`}
          style={{ flex: 1, minHeight: 60, color: t.ink, fontSize: 44, fontWeight: '700', ...numeric }} />
      </View>
      {error ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Icon name="warning" size={18} color={t.warn} />
          <Text style={{ color: t.warn, fontSize: 15, fontWeight: '600', flex: 1 }}>{error}</Text>
        </View>
      ) : null}
      {picks.length ? (
        <Section t={t} title="Recent">
          <RecentPicks t={t} cur={cur} picks={picks} onPick={applyPick} />
        </Section>
      ) : null}
      <Button t={t} icon="save" label="Save" onPress={save} disabled={minor === null} />
      <Section t={t} title="Category">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {CATEGORIES.map((c) => <Chip key={c} t={t} label={CATEGORY_LABEL[c]} icon={CATEGORY_ICON[c]} selected={category === c} onPress={() => setCategory(c)} />)}
        </View>
      </Section>
      <Section t={t} title="Date">
        <View style={{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, padding: 16, alignItems: 'flex-start', gap: 10 }}>
          <Stepper t={t} value={back} min={0} max={Math.max(365, back)} text={dayLabel(addDays(today, -back), today)} spoken="Days ago" onChange={setBack} />
        </View>
      </Section>
      <Section t={t} title="Note">
        <View style={{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16 }}>
          <TextInput value={note} onChangeText={setNote} placeholder="Optional" placeholderTextColor={t.muted} maxLength={MAX_NOTE} returnKeyType="done" accessibilityLabel="Note"
            style={{ minHeight: 52, color: t.ink, fontSize: 18, fontFamily: display }} />
        </View>
      </Section>
      {existing ? <Button t={t} icon="delete" label="Delete" quiet onPress={confirmDelete} /> : null}
    </ScrollView>
  );
}
