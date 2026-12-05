import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { PROCESS_LABELS, supersededIds, type Ticket } from '../../src/domain';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, PanelHeader, Screen, SectionLabel } from '../../src/ui/components';
import { Stamp } from '../../src/ui/stamp';
import { fonts, MIN_TARGET, space, tabular, useBeadTheme } from '../../src/ui/theme';

function Row({ label, value }: { label: string; value: string }) {
  const { p } = useBeadTheme();
  if (!value) return null;
  return (
    <View style={[styles.row, { borderBottomColor: p.rule }]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.k, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Text style={[styles.v, tabular, { color: p.ink }]}>{value}</Text>
    </View>
  );
}

function LinkRow({ label, ticket }: { label: string; ticket: Ticket }) {
  const { p } = useBeadTheme();
  const text = `${ticket.jointId} · ${ticket.date}`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${text}`}
      accessibilityHint="Opens that ticket"
      onPress={() => router.push({ pathname: '/ticket/[id]', params: { id: ticket.id } })}
      style={[styles.link, { borderColor: p.rule, backgroundColor: p.panel }]}
    >
      <Text style={[styles.k, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Text style={[styles.linkText, { color: p.accent }]}>{text}</Text>
    </Pressable>
  );
}

/** Read-only ticket. There is no edit: a mistake is fixed by logging a correction that references this ticket. */
export default function TicketView() {
  const { p } = useBeadTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useRecords();
  const ticket = data.tickets.find((t) => t.id === id);
  if (!ticket) {
    return (
      <Screen>
        <Body>This ticket is no longer in your records.</Body>
        <Button kind="quiet" label="Back" onPress={() => router.back()} />
      </Screen>
    );
  }
  const welder = data.welders.find((w) => w.id === ticket.welderId);
  const project = data.projects.find((pr) => pr.id === ticket.projectId);
  const original = ticket.correctsId ? data.tickets.find((t) => t.id === ticket.correctsId) : undefined;
  const correction = data.tickets.find((t) => t.correctsId === ticket.id);
  const superseded = supersededIds(data.tickets).has(ticket.id);
  return (
    <Screen footer={!superseded ? <Button kind="quiet" label="Log a correction" hint="Creates a new ticket that replaces this one" onPress={() => router.push({ pathname: '/inspect', params: { corrects: ticket.id } })} /> : undefined}>
      <PanelHeader reference={`${ticket.date} · ${project?.name ?? 'Project'}`} title={ticket.jointId} />
      <View style={styles.stamp} accessible accessibilityLabel={`Result: ${ticket.result}`}>
        <Stamp word={ticket.result} color={ticket.result === 'ACCEPT' ? p.accept : p.reject} size="large" />
      </View>
      {superseded ? <Banner text="This ticket was replaced by a correction. It stays on file and no longer counts toward continuity or rates." /> : null}
      <SectionLabel>Record</SectionLabel>
      <Row label="Welder" value={welder ? `${welder.stamp} · ${welder.name}` : ''} />
      <Row label="Process" value={PROCESS_LABELS[ticket.process]} />
      <Row label="Position" value={ticket.position} />
      <Row label="WPS reference" value={ticket.wps} />
      <Row label="Defect type" value={ticket.defect} />
      <Row label="Note" value={ticket.note} />
      <Row label="Logged at" value={ticket.loggedAt.replace('T', ' ').slice(0, 16) + ' UTC'} />
      {original ? <LinkRow label="Corrects" ticket={original} /> : null}
      {correction ? <LinkRow label="Corrected by" ticket={correction} /> : null}
      <Body muted>Logged tickets cannot be edited or deleted.</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stamp: { marginBottom: space.l, paddingVertical: space.m },
  row: { paddingVertical: space.s, borderBottomWidth: StyleSheet.hairlineWidth, gap: 2 },
  k: { fontFamily: fonts.stamp, fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  v: { fontFamily: fonts.body, fontSize: 17 },
  link: { borderWidth: 1, padding: space.m, marginTop: space.m, minHeight: MIN_TARGET, gap: 2 },
  linkText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
});
