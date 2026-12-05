import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PROCESS_LABELS, type Project, type Ticket, type Welder } from '../domain';
import { Stamp } from './stamp';
import { fonts, MIN_TARGET, space, tabular, useBeadTheme } from './theme';

export function describeTicket(t: Ticket, welder: Welder | undefined, project: Project | undefined, superseded: boolean): string {
  const parts = [
    `Joint ${t.jointId}`, t.date, project ? `Project ${project.name}` : '', welder ? `Welder ${welder.name}, stamp ${welder.stamp}` : '',
    `${PROCESS_LABELS[t.process]}${t.position ? `, position ${t.position}` : ''}`, t.wps ? `WPS ${t.wps}` : '',
    t.result, t.defect ? `Defect: ${t.defect}` : '', t.correctsId ? 'Correction of an earlier ticket' : '',
    superseded ? 'Replaced by a later correction, not counted' : '',
  ];
  return parts.filter(Boolean).join('. ');
}

/** Dashed perforation along the top edge of a ticket, drawn from short bars so it renders the same on both platforms. */
export function Perforation() {
  const { p } = useBeadTheme();
  return (
    <View style={styles.perf} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 28 }, (_, i) => <View key={i} style={[styles.dash, { backgroundColor: p.muted }]} />)}
    </View>
  );
}

/** An inspection ticket: perforated top edge, square corners, result stamp. Opens the read-only ticket view. */
export function TicketCard({ ticket, welder, project, superseded, showProject, onPress }: {
  ticket: Ticket; welder: Welder | undefined; project: Project | undefined; superseded: boolean; showProject: boolean; onPress: () => void;
}) {
  const { p } = useBeadTheme();
  const color = ticket.result === 'ACCEPT' ? p.accept : p.reject;
  const meta = [PROCESS_LABELS[ticket.process], ticket.position, ticket.wps].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describeTicket(ticket, welder, project, superseded)}
      accessibilityHint="Opens the ticket"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <Perforation />
      <View style={styles.top} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <View style={styles.main}>
          <Text style={[styles.joint, { color: p.ink }, superseded ? styles.struck : null]} numberOfLines={2}>{ticket.jointId}</Text>
          <Text style={[styles.meta, tabular, { color: p.muted }]}>
            {ticket.date}{welder ? ` · ${welder.stamp}` : ''}{showProject && project ? ` · ${project.name}` : ''}
          </Text>
          <Text style={[styles.meta, { color: p.muted }]}>{meta}</Text>
          {ticket.defect ? <Text style={[styles.defect, { color: p.reject }]}>{ticket.defect}</Text> : null}
          {ticket.correctsId ? <Text style={[styles.tag, { color: p.accent }]}>CORRECTION</Text> : null}
          {superseded ? <Text style={[styles.tag, { color: p.soon }]}>REPLACED BY A CORRECTION · NOT COUNTED</Text> : null}
        </View>
        <Stamp word={ticket.result} color={color} size="small" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, paddingHorizontal: space.l, paddingBottom: space.l, paddingTop: space.s, marginBottom: space.m, minHeight: MIN_TARGET },
  perf: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: space.m },
  dash: { width: 6, height: 2 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m },
  main: { flex: 1, gap: 2 },
  joint: { fontFamily: fonts.stamp, fontSize: 24, fontWeight: '900', letterSpacing: 0.5 },
  struck: { textDecorationLine: 'line-through' },
  meta: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20 },
  defect: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700', marginTop: 2 },
  tag: { fontFamily: fonts.stamp, fontSize: 13, fontWeight: '900', letterSpacing: 1.2, marginTop: 2 },
});
