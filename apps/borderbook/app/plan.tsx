import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { markTaken } from '../src/data/repository';
import { describeTrip, sortTrips, type Trip } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Button, EmptyState, Screen } from '../src/ui/components';
import { confirm } from '../src/ui/confirm';
import { hapticSuccess } from '../src/ui/haptics';
import { PlanPreview } from '../src/ui/PlanPreview';
import { dateText, placeName } from '../src/ui/format';
import { RADIUS, serif, space, useBorderTheme } from '../src/ui/theme';

function Plan({ trip, onTaken, busy }: { trip: Trip; onTaken: (t: Trip) => void; busy: boolean }) {
  const { p } = useBorderTheme();
  const { records, today } = useApp();
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Text style={[serif, styles.title, { color: p.ink }]}>{`${placeName(trip.place)} (${trip.place})`}</Text>
      <Text style={[styles.dates, { color: p.muted }]}>{`${dateText(trip.entry)} to ${dateText(trip.exit ?? trip.entry)}`}</Text>
      <PlanPreview candidate={trip} records={records} today={today} />
      <Button icon="done" label="Mark taken" accessibilityLabel="Mark this planned trip as taken" onPress={() => onTaken(trip)} disabled={busy} />
      <Button kind="quiet" icon="edit" label="Edit" accessibilityLabel="Edit this planned trip" onPress={() => router.push({ pathname: '/trip-form', params: { id: trip.id } })} />
    </View>
  );
}

export default function PlanScreen() {
  const { records, refresh, today } = useApp();
  const [notice, setNotice] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const planned = sortTrips(records.trips.filter((t) => t.planned)).reverse();

  const taken = async (trip: Trip) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      if (!(await confirm('Mark as taken?', `${describeTrip(trip)} becomes a real trip and counts in your totals.`, 'Mark taken', false))) return;
      await markTaken(trip.id, today);
      hapticSuccess();
      await refresh();
      setNotice({ text: 'Trip marked as taken.', tone: 'info' });
    } catch (e: unknown) {
      setNotice({ text: e instanceof Error ? e.message : 'This trip could not be updated.', tone: 'error' });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  const addPlan = <Button icon="add" label="Plan trip" accessibilityLabel="Plan a trip" onPress={() => router.push({ pathname: '/trip-form', params: { planned: '1' } })} />;
  return (
    <Screen footer={planned.length > 0 ? addPlan : undefined}>
      {notice ? <Banner tone={notice.tone} text={notice.text} onDismiss={() => setNotice(null)} /> : null}
      {planned.length === 0 ? (
        <EmptyState icon="calendar" title="No planned trips">{addPlan}</EmptyState>
      ) : planned.map((t) => <Plan key={t.id} trip={t} onTaken={(x) => void taken(x)} busy={busy} />)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, marginBottom: space.l },
  title: { fontSize: 20, fontWeight: '700' },
  dates: { fontSize: 14, marginBottom: space.xs },
});
