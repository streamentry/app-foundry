import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { type Ticket, type WelderContinuity, ticketStats } from '../domain';
import { Body, Button, EmptyCard, PanelHeader, Readout, SectionLabel } from './components';
import { ProcessPanel } from './process-panel';
import { space, useBeadTheme } from './theme';

/** Top of the welder screen: identity, continuity per qualified process, and ticket statistics. */
export function WelderHeader({ item, tickets }: { item: WelderContinuity; tickets: readonly Ticket[] }) {
  const { p } = useBeadTheme();
  const { welder } = item;
  const stats = ticketStats(tickets);
  return (
    <View>
      <PanelHeader reference={welder.stamp} title={welder.name} note={welder.notes || undefined} />
      <SectionLabel>Continuity</SectionLabel>
      {item.processes.length === 0 ? (
        <EmptyCard title="No qualified process yet." text="Add a qualified process to track continuity." />
      ) : item.processes.map((pc) => (
        <ProcessPanel key={pc.qualification.id} pc={pc}
          onPress={() => router.push({ pathname: '/qualification-form', params: { welderId: welder.id, id: pc.qualification.id } })} />
      ))}
      <Button kind="quiet" label="Add process" hint="Adds a qualified welding process" onPress={() => router.push({ pathname: '/qualification-form', params: { welderId: welder.id } })} />
      <Body muted>Rejected welds still count as process use. The window is the number of days you set in Settings.</Body>
      <SectionLabel>Ticket history</SectionLabel>
      <View style={styles.stats}>
        <Readout label="Tickets" value={String(stats.total)} />
        <Readout label="Accept rate" value={stats.acceptPercent === null ? '—' : `${stats.acceptPercent}%`} color={stats.acceptPercent === null ? p.muted : p.accept} />
        <Readout label="Rejected" value={String(stats.rejected)} color={stats.rejected ? p.reject : p.muted} />
      </View>
      {tickets.length === 0 ? <Body muted>No tickets logged for this welder yet.</Body> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: space.s, marginBottom: space.l },
});
