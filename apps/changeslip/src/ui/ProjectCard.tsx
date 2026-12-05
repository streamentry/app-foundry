import { StyleSheet, Text, View } from 'react-native';
import type { ProjectSummary } from '../domain/index.ts';
import { money, signedMoney } from './format';
import { Amount, Row, Slip } from './slip';
import { fonts, space, useSlipTheme } from './theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** One project on the home screen: the revised contract sum, large, and what is still pending. */
export function ProjectCard({ summary: s, onPress }: { summary: ProjectSummary; onPress: () => void }) {
  const { p } = useSlipTheme();
  const c = s.project.currency;
  const pending = s.pendingCount > 0
    ? `${plural(s.pendingCount, 'pending change order', 'pending change orders')}, ${money(s.pendingMinor, c)}`
    : 'No pending change orders';
  return (
    <Slip
      onPress={onPress}
      accessibilityLabel={`${s.project.name}. Revised contract sum ${money(s.revisedMinor, c)}. ${pending}.`}
      accessibilityHint="Opens the project ledger"
    >
      <Text style={[styles.name, { color: p.ink }]}>{s.project.name}</Text>
      {s.project.client ? <Text style={[styles.client, { color: p.muted }]}>{s.project.client}</Text> : null}
      <Text style={[styles.caption, { color: p.muted }]}>REVISED CONTRACT SUM</Text>
      <Amount text={money(s.revisedMinor, c)} size={34} />
      <View style={styles.rows}>
        <Row label="Original contract" value={money(s.originalMinor, c)} muted />
        <Row label="Approved changes" value={signedMoney(s.approvedMinor, c)} muted />
      </View>
      <Text style={[styles.pending, { color: s.pendingCount > 0 ? p.ink : p.muted, borderTopColor: p.rule }]}>{pending}</Text>
    </Slip>
  );
}

const styles = StyleSheet.create({
  name: { fontFamily: fonts.heading, fontSize: 20, fontWeight: '800' },
  client: { fontFamily: fonts.body, fontSize: 15, marginTop: 2 },
  caption: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', letterSpacing: 1.4, marginTop: space.l, marginBottom: 2 },
  rows: { marginTop: space.m },
  pending: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '700', marginTop: space.m, paddingTop: space.m, borderTopWidth: 1, borderStyle: 'dashed' },
});
