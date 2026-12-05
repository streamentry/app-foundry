import { StyleSheet, View } from 'react-native';
import { plural, ticketStats, type Project, type Ticket } from '../domain';
import { shareTicketsCSV } from '../services/files';
import { Banner, Body, Button, PanelHeader, Readout } from './components';
import { space, useBeadTheme } from './theme';
import { useTask } from './useTask';

/** Top of the project screen: name, reject rate and CSV export. */
export function ProjectHeader({ project, tickets }: { project: Project; tickets: readonly Ticket[] }) {
  const { p } = useBeadTheme();
  const { message, clear, busy, run } = useTask();
  const stats = ticketStats(tickets);
  return (
    <View>
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={clear} /> : null}
      <PanelHeader reference="PROJECT" title={project.name} note={project.notes || undefined} />
      <View style={styles.stats}>
        <Readout label="Tickets" value={String(stats.total)} />
        <Readout label="Rejected" value={String(stats.rejected)} color={stats.rejected ? p.reject : p.muted} />
        <Readout label="Reject rate" value={stats.rejectPercent === null ? '—' : `${stats.rejectPercent}%`} color={stats.rejected ? p.reject : p.muted} />
      </View>
      <Body muted>Rates count each ticket once: an original replaced by a correction is left out.</Body>
      <Button kind="quiet" label="Export tickets (CSV)" disabled={busy || tickets.length === 0}
        onPress={() => void run(async () => `Exported ${plural(await shareTicketsCSV(project.id), 'ticket', 'tickets')}.`)} />
      {tickets.length === 0 ? <Body muted>No tickets logged for this project yet.</Body> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: space.s, marginBottom: space.m },
});
