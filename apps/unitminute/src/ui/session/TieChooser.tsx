import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { TieGroup } from '../../domain/index.ts';
import { Chip } from '../fields';
import { space, useUnitTheme } from '../theme';

/** "Tie — you choose": equal remainders at the cut, so the user picks which codes get the leftover unit. */
export function TieChooser({ tie, picks, disabled, onChange }: { tie: TieGroup; picks: readonly string[]; disabled: boolean; onChange: (next: string[]) => void }) {
  const { p } = useUnitTheme();
  const toggle = (code: string) => {
    if (disabled) return;
    if (picks.includes(code)) { onChange(picks.filter((c) => c !== code)); return; }
    onChange([...picks, code].slice(-tie.slots));
  };
  return (
    <View style={[styles.box, { borderColor: p.belowThreshold, backgroundColor: p.panel }]}>
      <View style={styles.head}>
        <Icon name="warning" size={20} color={p.belowThreshold} />
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Tie — you choose</Text>
      </View>
      <Text style={[styles.help, { color: p.muted }]}>{`Same remainder. ${tie.slots === 1 ? 'Pick 1 code' : `Pick ${tie.slots} codes`} to get the leftover unit.`}</Text>
      <View style={styles.chips}>
        {tie.codes.map((c) => <Chip key={c} label={c} on={picks.includes(c)} onPress={() => toggle(c)} hint="Gives this code the leftover unit" />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1.5, borderRadius: 14, padding: space.l, gap: space.s, marginVertical: space.m },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  title: { fontSize: 18, fontWeight: '700' },
  help: { fontSize: 14, lineHeight: 20 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
});
