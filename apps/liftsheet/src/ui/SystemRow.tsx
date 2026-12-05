import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { PRICEABLE, type EstimateLine, type Grade, type Item } from '../domain/index.ts';
import { Button } from './components';
import { GradeControl, type CHOICES } from './GradeControl';
import { LineSummary } from './LineSummary';
import { fonts, GLYPH_ICON, MIN_TARGET, space, useLiftTheme } from './theme';

export interface SystemRowProps {
  readonly item: Item;
  readonly lines: readonly EstimateLine[];
  readonly currency: string;
  readonly onGrade: (grade: (typeof CHOICES)[number]) => void;
  readonly onEdit: () => void;
  readonly onAddLine: () => void;
  readonly onEditLine: (line: EstimateLine) => void;
}

/** One system on the rail: pictogram and name at the start, the three-state control at the trailing edge, priced lines below. */
export function SystemRow({ item, lines, currency, onGrade, onEdit, onAddLine, onEditLine }: SystemRowProps) {
  const { p } = useLiftTheme();
  const priceable = PRICEABLE.includes(item.grade as Grade);
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={styles.top}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.name}, edit name and note`}
          onPress={onEdit}
          style={styles.title}
        >
          <Icon name={GLYPH_ICON[item.glyph]} size={22} color={p.accent} weight="semibold" />
          <View style={styles.flex}>
            <Text style={[styles.name, { color: p.ink }]}>{item.name}</Text>
            {item.note ? <Text numberOfLines={2} style={[styles.note, { color: p.muted }]}>{item.note}</Text> : null}
          </View>
        </Pressable>
        <GradeControl value={item.grade} label={item.name} onChange={onGrade} />
      </View>
      {priceable ? (
        <View style={styles.lines}>
          {lines.map((l) => <LineSummary key={l.id} line={l} currency={currency} onPress={l.decision === 'pending' ? () => onEditLine(l) : undefined} />)}
          <Button kind="quiet" icon="add" label="Add line" accessibilityLabel={`Add an estimate line for ${item.name}`} onPress={onAddLine} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { borderWidth: 1, borderRadius: 14, padding: space.m, marginBottom: space.s },
  top: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.m, minHeight: 64 - 2 * space.m + 28 },
  title: { flex: 1, minWidth: 120, minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', gap: space.s },
  name: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 22, fontWeight: '800' },
  note: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, marginTop: 2 },
  lines: { marginTop: space.s },
});
