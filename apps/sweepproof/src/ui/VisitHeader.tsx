import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { visitCounts, visitStatus, type Site, type Visit } from '../domain/index.ts';
import { IconButton } from './controls';
import { formatDate, formatElapsed, formatMinutes, formatTime } from './format';
import { Panel, ScreenTitle } from './layout';
import { useNow } from './motion';
import { fonts, space, tabular, useSweepTheme } from './theme';
import { StateChip } from './visuals';

/** Site, status, timer (running or final) and counts. The timer comes from the stored start time. */
export function VisitHeader({ visit, site }: { visit: Visit; site: Site | undefined }) {
  const { p } = useSweepTheme();
  const open = visit.endedAt === null && visit.voidedAt === null;
  const now = useNow(1000, open);
  const status = visitStatus(visit, now);
  const c = visitCounts(visit);
  const clock = visit.endedAt === null ? formatElapsed(now - visit.startedAt) : formatMinutes(visit.durationMinutes ?? 0);
  return (
    <View>
      <ScreenTitle
        icon="timer"
        title={site?.name ?? 'Visit'}
        right={open ? <IconButton icon="note" label="Visit details" onPress={() => router.push({ pathname: '/visit-details', params: { id: visit.id } })} /> : null}
      />
      <Panel>
        <View style={styles.top}>
          <Text accessibilityRole="timer" accessibilityLabel={`${open ? 'Elapsed' : 'Duration'} ${clock}`} style={[styles.clock, tabular, { color: p.ink }]}>{clock}</Text>
          <StateChip state={status} />
        </View>
        <Text style={[styles.meta, tabular, { color: p.muted }]}>
          {`${formatDate(visit.date)}, started ${formatTime(visit.startedAt)}${visit.endedAt === null ? '' : `, ended ${formatTime(visit.endedAt)}`}`}
        </Text>
        {visit.cleaner ? <Text style={[styles.meta, { color: p.muted }]}>{`Cleaner: ${visit.cleaner}`}</Text> : null}
        <Text style={[styles.meta, tabular, { color: p.ink }]}>{`${c.done} done, ${c.skipped} skipped, ${c.issues} issues, ${c.pending} not marked`}</Text>
        {visit.notes ? <Text style={[styles.notes, { color: p.ink }]}>{visit.notes}</Text> : null}
        {visit.voidReason ? <Text style={[styles.meta, { color: p.void }]}>{`Void: ${visit.voidReason}`}</Text> : null}
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, flexWrap: 'wrap', marginBottom: space.s },
  clock: { fontFamily: fonts.heading, fontSize: 32, fontWeight: '700' },
  meta: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: space.xs },
  notes: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, marginTop: space.s },
});
