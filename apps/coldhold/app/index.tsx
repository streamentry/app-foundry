import { router } from 'expo-router';
import { useReviewAtRest } from '@foundry/review-request';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { groupByKind, type BoardCounts } from '../src/domain/board.ts';
import { dayChecklist } from '../src/domain/checklist.ts';
import { STARTER_UNITS } from '../src/domain/units.ts';
import { review } from '../src/review.ts';
import { saveUnits } from '../src/data/repository.ts';
import { newId } from '../src/domain/text.ts';
import { useHold } from '../src/state/AppState';
import { Banner, Body, Button, Heading, HeaderLink, Screen, SectionLabel } from '../src/ui/components';
import { hapticSuccess } from '../src/ui/haptics.ts';
import { fonts, MIN_TARGET, space, tabular, useHoldTheme } from '../src/ui/theme.ts';
import { UnitRowView } from '../src/ui/UnitRowView';
import { useState } from 'react';

function boardNote(c: BoardCounts): string {
  const parts = [
    c.out ? `${c.out} out of range` : null,
    c.due ? `${c.due} due now` : null,
    c.noLimits ? `${c.noLimits} need limits` : null,
    c.ok ? `${c.ok} OK` : null,
  ].filter((x): x is string => x !== null);
  return parts.join(' · ');
}

function NavTile({ label, detail, onPress }: { label: string; detail?: string; onPress: () => void }) {
  const { p } = useHoldTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.8 : 1 }]}
    >
      <Text style={[styles.tileLabel, { color: p.ink }]}>{label}</Text>
      {detail ? <Text style={[styles.tileDetail, tabular, { color: p.muted }]}>{detail}</Text> : null}
    </Pressable>
  );
}

function EmptyBoard() {
  const { p } = useHoldTheme();
  const { refresh } = useHold();
  const [error, setError] = useState<string | null>(null);
  const addStarters = async () => {
    try {
      await saveUnits(STARTER_UNITS.map((s) => ({ id: newId('unit'), name: s.name, kind: s.kind, minTenths: null, maxTenths: null, intervalHours: 4 })));
      hapticSuccess();
      await refresh();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The starter units could not be added.');
    }
  };
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      <Text style={[styles.emptyTitle, { color: p.ink }]}>Add your first fridge.</Text>
      <Body muted>
        Name a unit and set the temperature limit you work to. ColdHold then asks for a reading when it is due, and asks
        what you did whenever a reading is outside the limit. Your records stay on this device.
      </Body>
      <Button label="Add fridge" onPress={() => router.push({ pathname: '/unit-form', params: { kind: 'cold' } })} />
      <Button kind="quiet" label="Add starter units" onPress={() => void addStarters()}
        hint="Adds a walk-in cooler, a freezer and a hot-holding unit with no limits yet" />
      <Body muted>Starter units are names only. You set each limit before recording.</Body>
    </View>
  );
}

export default function Board() {
  const { p } = useHoldTheme();
  useReviewAtRest(review);
  const { loading, error, board, counts, scale, today, items, ticks } = useHold();
  const groups = groupByKind(board);
  const sections = dayChecklist(items, ticks, today);
  const total = sections.reduce((n, s) => n + s.rows.length, 0);
  const done = sections.reduce((n, s) => n + s.done, 0);
  const open = (id: string, hasLimits: boolean) => router.push(
    hasLimits ? { pathname: '/record', params: { unitId: id } } : { pathname: '/unit-form', params: { id } },
  );

  return (
    <Screen>
      <Heading
        eyebrow={today}
        title="Today's board"
        note={board.length ? boardNote(counts) : 'Fridges, freezers and hot holding, with the last reading on each.'}
        right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
      />
      {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}
      {!loading && board.length === 0 ? <EmptyBoard /> : null}

      <View style={styles.tiles}>
        <NavTile label="Checklist" detail={total ? `${done} of ${total} done` : 'Set up'} onPress={() => router.push('/checklist')} />
        <NavTile label="Log" onPress={() => router.push('/log')} />
        <NavTile label="Units" detail={board.length ? String(board.length) : undefined} onPress={() => router.push('/units')} />
      </View>

      {groups.cold.length > 0 ? <SectionLabel>Cold</SectionLabel> : null}
      {groups.cold.map((r) => <UnitRowView key={r.unit.id} row={r} scale={scale} onPress={() => open(r.unit.id, r.status !== 'noLimits')} />)}
      {groups.hot.length > 0 ? <SectionLabel>Hot</SectionLabel> : null}
      {groups.hot.map((r) => <UnitRowView key={r.unit.id} row={r} scale={scale} onPress={() => open(r.unit.id, r.status !== 'noLimits')} />)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: 12, padding: space.xl, marginBottom: space.l },
  emptyTitle: { fontFamily: fonts.body, fontSize: 24, lineHeight: 30, fontWeight: '800', marginBottom: space.s },
  tiles: { flexDirection: 'row', gap: space.s, marginBottom: space.s },
  tile: { flex: 1, minHeight: MIN_TARGET + 20, borderWidth: 1, borderRadius: 12, justifyContent: 'center', paddingHorizontal: space.m, paddingVertical: space.s },
  tileLabel: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  tileDetail: { fontFamily: fonts.body, fontSize: 13, marginTop: 2 },
});
