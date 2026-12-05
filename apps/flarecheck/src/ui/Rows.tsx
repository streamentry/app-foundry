import { Pressable, StyleSheet, Text, View } from 'react-native';
import { describeDeficiencyAge } from '../domain/inspection.ts';
import { describeDue, type SiteSummary } from '../domain/site.ts';
import { describeProgress } from '../domain/inspection.ts';
import type { Deficiency } from '../domain/types.ts';
import { DueTag, SeverityTag } from './Tags';
import { MIN_TARGET, RADIUS, space, tabular, useFlareTheme } from './theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function SiteRow({ summary, onPress, draftAnswered, draftTotal }: {
  summary: SiteSummary; onPress: () => void; draftAnswered?: number; draftTotal?: number;
}) {
  const { p } = useFlareTheme();
  const { site, due, openDeficiencies, draft } = summary;
  const dueText = describeDue(due);
  const open = openDeficiencies > 0 ? plural(openDeficiencies, 'open deficiency', 'open deficiencies') : 'No open deficiencies';
  const draftText = draft && draftAnswered !== undefined && draftTotal !== undefined
    ? `Draft in progress, ${describeProgress({ answered: draftAnswered, total: draftTotal })}` : draft ? 'Draft in progress' : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${site.name}. ${dueText}. ${open}.${draftText ? ` ${draftText}.` : ''}`}
      accessibilityHint="Opens this site"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <View style={styles.top}>
        <Text style={[styles.name, { color: p.ink }]}>{site.name}</Text>
        <DueTag status={due.status} />
      </View>
      {site.address ? <Text style={[styles.muted, { color: p.muted }]}>{site.address}</Text> : null}
      <Text style={[styles.line, tabular, { color: p.ink }]}>{dueText}</Text>
      <Text style={[styles.line, { color: openDeficiencies > 0 ? p.deficient : p.muted, fontWeight: openDeficiencies > 0 ? '700' : '400' }]}>{open}</Text>
      {draftText ? <Text style={[styles.line, { color: p.accent, fontWeight: '700' }]}>{draftText}</Text> : null}
    </Pressable>
  );
}

export function DeficiencyRow({ deficiency, siteName, onPress }: { deficiency: Deficiency; siteName?: string; onPress: () => void }) {
  const { p } = useFlareTheme();
  const age = describeDeficiencyAge(deficiency);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${deficiency.severity} severity. ${deficiency.itemText}.${siteName ? ` ${siteName}.` : ''} ${age}.`}
      accessibilityHint="Opens this deficiency"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? p.well : p.panel, borderColor: p.rule }]}
    >
      <SeverityTag severity={deficiency.severity} />
      <Text style={[styles.name, styles.item, { color: p.ink }]}>{deficiency.itemText}</Text>
      {siteName ? <Text style={[styles.muted, { color: p.muted }]}>{siteName}</Text> : null}
      <Text style={[styles.line, tabular, { color: p.muted }]}>{age}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: MIN_TARGET, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.l, marginBottom: space.s },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.m, marginBottom: space.xs },
  name: { flex: 1, fontSize: 18, fontWeight: '700' },
  item: { marginTop: space.s },
  muted: { fontSize: 15, lineHeight: 21 },
  line: { fontSize: 15, lineHeight: 22, marginTop: space.xs },
});
