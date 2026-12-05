import type { ReactNode } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  describeEvent, describeNextFeed, describeSinceMeal, describeTrend, EVENT_LABELS, SEX_LABELS, sortEvents,
} from '../../src/domain/roster';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, FeedTag, LabelStrip, LampHeader, ListScreen, Screen, SectionLabel } from '../../src/ui/components';
import { feedColor, fonts, MIN_TARGET, space, useScaleTheme } from '../../src/ui/theme';

function Stat({ title, children }: { title: string; children: ReactNode }) {
  const { p } = useScaleTheme();
  return (
    <View style={[styles.stat, { backgroundColor: p.tile, borderColor: p.rule }]} accessible>
      <Text style={[styles.statTitle, { color: p.muted }]}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

export default function AnimalDetail() {
  const { p } = useScaleTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { summaries, events } = useRecords();
  const summary = summaries.find((s) => s.animal.id === id);

  if (!summary) {
    return (
      <Screen>
        <Body>This animal is no longer in your records.</Body>
        <Button kind="quiet" label="Back to the roster" onPress={() => router.back()} />
      </Screen>
    );
  }

  const { animal } = summary;
  const history = sortEvents(events.filter((e) => e.animalId === animal.id));
  const c = feedColor(p, summary.feedStatus);
  const facts = [animal.species, animal.morph, animal.sex === 'unknown' ? '' : SEX_LABELS[animal.sex], animal.sinceDate ? `since ${animal.sinceDate}` : '']
    .filter(Boolean).join(' · ');
  const rota = animal.feedIntervalDays
    ? `Every ${animal.feedIntervalDays} day${animal.feedIntervalDays === 1 ? '' : 's'} after the last feeding entry (your setting)`
    : 'Set an interval on this animal to see feeding days';

  const header = (
    <>
      <Stack.Screen options={{
        title: animal.name,
        headerRight: () => (
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${animal.name}`} style={styles.edit}
            onPress={() => router.push({ pathname: '/animal-form', params: { id: animal.id } })}>
            <Text style={[styles.editText, { color: p.accent }]}>Edit</Text>
          </Pressable>
        ),
      }} />
      <View style={[styles.labelWrap, { borderColor: p.rule }]}>
        <LabelStrip code={animal.enclosure || 'No enclosure label'} />
      </View>
      <LampHeader kicker={facts || 'Care log'} title={animal.name} note={animal.notes || undefined} />

      <View style={styles.grid}>
        <Stat title="Last meal">
          <Text style={[styles.statBig, { color: p.ink }]}>{describeSinceMeal(summary)}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>
            {summary.lastMeal ? `Eaten ${summary.lastMeal.date}` : 'Log a feeding with outcome “eaten”'}
          </Text>
        </Stat>
        <Stat title="Next feeding">
          <FeedTag status={summary.feedStatus} />
          <Text style={[styles.statBig, { color: c }]}>{describeNextFeed(summary)}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>{summary.nextFeed ? `${summary.nextFeed} · ${rota}` : rota}</Text>
        </Stat>
        <Stat title="Refusals in a row">
          <Text style={[styles.statBig, { color: p.ink }]}>{summary.refusals === 0 ? 'None' : String(summary.refusals)}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>Counted back from the latest feeding entry</Text>
        </Stat>
        <Stat title="Sheds">
          <Text style={[styles.statBig, { color: p.ink }]}>{summary.lastShed ? `Last ${summary.lastShed.date}` : 'No shed logged'}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>
            {summary.shedGaps.length ? `Days between recent sheds: ${summary.shedGaps.join(' · ')}` : 'Gaps appear after two sheds'}
          </Text>
        </Stat>
        <Stat title="Weight">
          <Text style={[styles.statBig, { color: p.ink }]}>{describeTrend(summary.trend)}</Text>
          <Text style={[styles.statSmall, { color: p.muted }]}>Latest compared with the one before</Text>
        </Stat>
      </View>
      <Body muted>
        These figures only describe what you logged. They are not a health assessment. If you&apos;re worried about your
        animal, contact a reptile veterinarian.
      </Body>

      <SectionLabel>{`Care log · ${history.length}`}</SectionLabel>
      {history.length === 0 ? <Body muted>Nothing logged yet. Use the roster tile or Log an entry below.</Body> : null}
    </>
  );

  return (
    <ListScreen
      header={header}
      data={history}
      keyExtractor={(e) => e.id}
      footer={<Button label="Log an entry" onPress={() => router.push({ pathname: '/event-form', params: { animalId: animal.id } })} />}
      renderItem={(e) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${EVENT_LABELS[e.kind]} on ${e.date}: ${describeEvent(e)}${e.note ? `. ${e.note}` : ''}`}
          accessibilityHint="Edit this entry"
          onPress={() => router.push({ pathname: '/event-form', params: { animalId: animal.id, id: e.id } })}
          style={({ pressed }) => [styles.entry, { borderBottomColor: p.rule, opacity: pressed ? 0.7 : 1 }]}
        >
          <View style={styles.entryHead}>
            <Text style={[styles.entryKind, { color: p.accent }]}>{EVENT_LABELS[e.kind].toUpperCase()}</Text>
            <Text style={[styles.entryDate, { color: p.muted }]}>{e.date}</Text>
          </View>
          {e.kind !== 'note' ? <Text style={[styles.entryText, { color: p.ink }]}>{describeEvent(e)}</Text> : null}
          {e.note ? <Text style={[styles.entryNote, { color: e.kind === 'note' ? p.ink : p.muted }]}>{e.note}</Text> : null}
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  edit: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  editText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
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
