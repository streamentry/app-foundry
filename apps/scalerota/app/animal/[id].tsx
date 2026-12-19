import { useEffect, useState, type ReactNode } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import {
  describeEvent, describeNextFeed, describeSinceMeal, describeTrend, EVENT_KINDS, EVENT_LABELS, SEX_LABELS, sortEvents, type EventKind,
} from '../../src/domain/roster';
import { countByKind, filterByKind, weightSeries, type KindFilter } from '../../src/domain/history';
import { formatDay, formatDayRelative } from '../../src/domain/dates';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, EmptyState, FeedTag, IconButton, LabelStrip, LampHeader, ListScreen, Screen, SectionLabel } from '../../src/ui/components';
import { WeightChart } from '../../src/ui/WeightChart';
import { hapticSelection } from '../../src/ui/haptics';
import { feedColor, fonts, MIN_TARGET, space, useScaleTheme } from '../../src/ui/theme';

const EVENT_ICON: Readonly<Record<EventKind, IconName>> = {
  feed: 'feed', shed: 'shed', weight: 'weight', care: 'medical', note: 'note',
};

interface FilterChipProps {
  label: string;
  icon: IconName;
  checked: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}

/** Pill chip shaped like the Choice chips in components.tsx. */
function FilterChip({ label, icon, checked, accessibilityLabel, onPress }: FilterChipProps) {
  const { p } = useScaleTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked }}
      accessibilityLabel={accessibilityLabel}
      onPress={() => {
        if (!checked) hapticSelection();
        onPress();
      }}
      style={[styles.chip, { borderColor: checked ? p.accent : p.rule, backgroundColor: checked ? p.accent : p.tile }]}
    >
      <Icon name={icon} size={14} color={checked ? p.onAccent : p.accent} weight="semibold" />
      <Text style={[styles.chipText, { color: checked ? p.onAccent : p.ink }]}>{label}</Text>
    </Pressable>
  );
}

function Stat({ title, icon, children }: { title: string; icon: IconName; children: ReactNode }) {
  const { p } = useScaleTheme();
  return (
    <View style={[styles.stat, { backgroundColor: p.tile, borderColor: p.rule }]} accessible>
      <View style={styles.statHead}>
        <Icon name={icon} size={16} color={p.accent} weight="semibold" />
        <Text style={[styles.statTitle, { color: p.muted }]}>{title.toUpperCase()}</Text>
      </View>
      {children}
    </View>
  );
}

export default function AnimalDetail() {
  const { p } = useScaleTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { summaries, events, today } = useRecords();
  const [filter, setFilter] = useState<KindFilter>('all');
  useEffect(() => { setFilter('all'); }, [id]);
  const summary = summaries.find((s) => s.animal.id === id);

  if (!summary) {
    return (
      <Screen>
        <Body>This animal is no longer in your records.</Body>
        <Button kind="quiet" icon="chevronLeft" label="Back" accessibilityLabel="Back to the roster" onPress={() => router.back()} />
      </Screen>
    );
  }

  const { animal } = summary;
  const history = sortEvents(events.filter((e) => e.animalId === animal.id));
  const counts = countByKind(history);
  const kindsWithEntries = EVENT_KINDS.filter((k) => counts[k] > 0);
  // Fall back to All if the chosen kind has no entries left (for example after a delete).
  const activeFilter: KindFilter = filter !== 'all' && counts[filter] === 0 ? 'all' : filter;
  const visible = filterByKind(history, activeFilter);
  const series = weightSeries(history);
  const c = feedColor(p, summary.feedStatus);
  const facts = [animal.species, animal.morph, animal.sex === 'unknown' ? '' : SEX_LABELS[animal.sex], animal.sinceDate ? `since ${formatDay(animal.sinceDate, today)}` : '']
    .filter(Boolean).join(' · ');
  const rota = animal.feedIntervalDays
    ? `Every ${animal.feedIntervalDays} day${animal.feedIntervalDays === 1 ? '' : 's'} (your setting)`
    : 'Set an interval to see feeding days';

  const header = (
    <>
      <Stack.Screen options={{
        title: animal.name,
        headerRight: () => (
          <IconButton icon="edit" bare label={`Edit ${animal.name}`}
            onPress={() => router.push({ pathname: '/animal-form', params: { id: animal.id } })} />
        ),
      }} />
      <View style={[styles.labelWrap, { borderColor: p.rule }]}>
        <LabelStrip code={animal.enclosure || 'No enclosure label'} />
      </View>
      <LampHeader icon="animal" kicker={facts || 'Care log'} title={animal.name} note={animal.notes || undefined} />

      <View style={styles.grid}>
        <Stat title="Last meal" icon="leaf">
          <Text style={[styles.statBig, { color: p.ink }]}>{describeSinceMeal(summary)}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>
            {summary.lastMeal ? `Eaten ${formatDayRelative(summary.lastMeal.date, today)}` : 'No eaten feeding logged'}
          </Text>
        </Stat>
        <Stat title="Next feeding" icon="calendar">
          <FeedTag status={summary.feedStatus} />
          <Text style={[styles.statBig, { color: c }]}>{describeNextFeed(summary)}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>{summary.nextFeed ? `${formatDay(summary.nextFeed, today)} · ${rota}` : rota}</Text>
        </Stat>
        <Stat title="Refusals in a row" icon="close">
          <Text style={[styles.statBig, { color: p.ink }]}>{summary.refusals === 0 ? 'None' : String(summary.refusals)}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>From the latest feeding entry</Text>
        </Stat>
        <Stat title="Sheds" icon="swap">
          <Text style={[styles.statBig, { color: p.ink }]}>{summary.lastShed ? `Last ${formatDay(summary.lastShed.date, today)}` : 'No shed logged'}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>
            {summary.shedGaps.length ? `Days between recent sheds: ${summary.shedGaps.join(' · ')}` : 'Gaps show after two sheds'}
          </Text>
        </Stat>
        <Stat title="Weight" icon="weight">
          <Text style={[styles.statBig, { color: p.ink }]}>{describeTrend(summary.trend)}</Text>
          {series ? <View style={styles.chartWrap}><WeightChart series={series} /></View> : null}
          <Text style={[styles.statSmall, { color: p.muted }]}>
            {series ? `Last ${series.points.length} weigh-ins` : 'Latest vs the one before'}
          </Text>
        </Stat>
      </View>
      <Body muted>Describes what you logged, not health. If you&apos;re worried, contact a reptile vet.</Body>

      <SectionLabel icon="history">{`Care log · ${visible.length}`}</SectionLabel>
      {kindsWithEntries.length >= 2 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Filter care log" style={styles.filterWrap}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.filterRow}>
            <FilterChip
              label="All"
              icon="list"
              checked={activeFilter === 'all'}
              accessibilityLabel={`Show all entries, ${history.length}`}
              onPress={() => setFilter('all')}
            />
            {kindsWithEntries.map((k) => (
              <FilterChip
                key={k}
                label={`${EVENT_LABELS[k]} · ${counts[k]}`}
                icon={EVENT_ICON[k]}
                checked={activeFilter === k}
                accessibilityLabel={`Show ${EVENT_LABELS[k].toLowerCase()} entries, ${counts[k]}`}
                onPress={() => setFilter(k)}
              />
            ))}
          </ScrollView>
        </View>
      ) : null}
      {visible.length === 0 ? <EmptyState icon="note" title="Nothing logged yet." /> : null}
    </>
  );

  return (
    <ListScreen
      header={header}
      data={visible}
      keyExtractor={(e) => e.id}
      footer={<Button icon="add" label="Log entry" accessibilityLabel="Log an entry" onPress={() => router.push({ pathname: '/event-form', params: { animalId: animal.id } })} />}
      renderItem={(e) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${EVENT_LABELS[e.kind]} on ${formatDayRelative(e.date, today)}: ${describeEvent(e)}${e.note ? `. ${e.note}` : ''}`}
          accessibilityHint="Edit this entry"
          onPress={() => router.push({ pathname: '/event-form', params: { animalId: animal.id, id: e.id } })}
          style={({ pressed }) => [styles.entry, { borderBottomColor: p.rule, opacity: pressed ? 0.7 : 1 }]}
        >
          <View style={styles.entryHead}>
            <View style={styles.entryKindRow}>
              <Icon name={EVENT_ICON[e.kind]} size={15} color={p.accent} weight="semibold" />
              <Text style={[styles.entryKind, { color: p.accent }]}>{EVENT_LABELS[e.kind].toUpperCase()}</Text>
            </View>
            <View style={styles.entryKindRow}>
              <Text style={[styles.entryDate, { color: p.muted }]}>{formatDay(e.date, today)}</Text>
              <Icon name="chevronRight" size={14} color={p.muted} weight="semibold" />
            </View>
          </View>
          {e.kind !== 'note' ? <Text style={[styles.entryText, { color: p.ink }]}>{describeEvent(e)}</Text> : null}
          {e.note ? <Text style={[styles.entryNote, { color: e.kind === 'note' ? p.ink : p.muted }]}>{e.note}</Text> : null}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  statHead: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  chartWrap: { marginTop: space.s },
  filterWrap: { marginBottom: space.s },
  filterRow: { gap: space.s, paddingVertical: 2 },
  chip: { minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 22 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  entryKindRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  labelWrap: { borderRadius: 10, overflow: 'hidden', borderWidth: 1, marginBottom: space.l },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m, marginBottom: space.m },
  stat: { flexGrow: 1, flexBasis: 260, borderWidth: 1, borderRadius: 12, padding: space.l, gap: space.xs },
  statTitle: { fontFamily: fonts.label, fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  statBig: { fontFamily: fonts.display, fontSize: 21, lineHeight: 27, fontWeight: '700' },
  statSmall: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  entry: { minHeight: MIN_TARGET + 12, paddingVertical: space.m, borderBottomWidth: StyleSheet.hairlineWidth, justifyContent: 'center' },
  entryHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.s },
  entryKind: { fontFamily: fonts.label, fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  entryDate: { fontFamily: fonts.body, fontSize: 14, fontVariant: ['tabular-nums'] },
  entryText: { fontFamily: fonts.body, fontSize: 17, lineHeight: 23, fontWeight: '600', marginTop: 2 },
  entryNote: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 2 },
});
