import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { deleteVisit } from '../data/repository';
import { useRecords } from '../state/AppState';
import { isOpen, PRIORITY_LABELS, type Finding, type Visit } from '../domain';
import { fonts, MIN_TARGET, space, tabular, useHoistTheme } from './theme';

export function FindingRow({ finding, unitName }: { finding: Finding; unitName: string }) {
  const { p } = useHoistTheme();
  const open = isOpen(finding);
  const meta = [open ? 'OPEN' : 'CLOSED', PRIORITY_LABELS[finding.priority].toUpperCase(), finding.redTagged ? 'RED-TAGGED / OUT OF SERVICE (AS RECORDED)' : ''].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${unitName}. ${finding.description}. ${meta.join(', ').toLowerCase()}. Opened ${finding.openedOn}.`}
      accessibilityHint="Opens this finding"
      onPress={() => router.push({ pathname: '/finding/[id]', params: { id: finding.id } })}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <Text style={[styles.rowMeta, { color: open ? p.finding : p.muted }]}>{unitName.toUpperCase()} · {meta.join(' · ')}</Text>
      <Text style={[styles.rowText, { color: p.ink }]}>{finding.description}</Text>
      <Text style={[styles.rowSub, tabular, { color: p.muted }]}>Opened {finding.openedOn}{finding.closedOn ? ` · closed ${finding.closedOn}` : ''}</Text>
    </Pressable>
  );
}

export function VisitRow({ visit, unitName }: { visit: Visit; unitName: string }) {
  const { p } = useHoistTheme();
  const { refresh } = useRecords();
  const done = visit.completed.map((c) => c.name).join(', ');
  const confirmDelete = () => Alert.alert(
    'Delete this visit?',
    `The visit on ${visit.date} will be removed from the log. Task dates are not changed. This cannot be undone.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete visit', style: 'destructive', onPress: () => { void deleteVisit(visit.id).then(refresh).catch(() => undefined); } },
    ],
  );
  return (
    <View style={[styles.visit, { borderBottomColor: p.rule, backgroundColor: p.panel }]}>
      <View
        style={styles.visitText}
        accessible
        accessibilityLabel={`${visit.date}. ${unitName}.${visit.callback ? ' Call-back.' : ''} ${done ? `Completed ${done}.` : 'No tasks completed.'} ${visit.notes}`}
      >
        <Text style={[styles.rowMeta, tabular, { color: p.muted }]}>{visit.date} · {unitName.toUpperCase()}{visit.callback ? ' · CALL-BACK' : ''}</Text>
        <Text style={[styles.rowText, { color: p.ink }]}>{done || 'No tasks completed'}</Text>
        {visit.notes ? <Text style={[styles.rowSub, { color: p.muted }]} numberOfLines={2}>{visit.notes}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={`Delete visit on ${visit.date}`} onPress={confirmDelete} style={styles.delete}>
        <Text style={[styles.deleteText, { color: p.overdue }]}>Delete</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET + 12, padding: space.m, borderBottomWidth: StyleSheet.hairlineWidth },
  rowMeta: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 0.8 },
  rowText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, fontWeight: '600', marginTop: 2 },
  visit: { minHeight: MIN_TARGET + 12, flexDirection: 'row', alignItems: 'center', padding: space.m, gap: space.s, borderBottomWidth: StyleSheet.hairlineWidth },
  visitText: { flex: 1 },
  delete: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center' },
  deleteText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
  rowSub: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, marginTop: 2 },
});
