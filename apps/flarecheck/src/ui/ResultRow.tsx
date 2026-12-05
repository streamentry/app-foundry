import { memo } from 'react';
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import type { FlatItem } from '../domain/checklist.ts';
import { RESULT_GLYPHS, RESULT_LABELS, RESULTS, SEVERITIES, SEVERITY_LABELS, type Deficiency, type ItemResult, type ResultValue, type Severity } from '../domain/types.ts';
import { hapticSelection } from './haptics';
import { SeverityTag } from './Tags';
import { fonts, RADIUS, RESULT_TARGET, resultColor, space, tabular, useFlareTheme } from './theme';

/** Above this font scale the three result cells stack vertically so words never truncate. */
const STACK_FONT_SCALE = 1.5;

interface Props {
  readonly item: FlatItem;
  readonly result: ItemResult | undefined;
  readonly carried: Deficiency | null;
  readonly onAnswer: (item: FlatItem, value: ResultValue) => void;
  readonly onSeverity: (item: FlatItem, severity: Severity) => void;
  readonly onNote: (item: FlatItem, note: string) => void;
}

function ResultCells({ item, result, onAnswer }: Pick<Props, 'item' | 'result' | 'onAnswer'>) {
  const { p } = useFlareTheme();
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale > STACK_FONT_SCALE;
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={`Result for ${item.text}`} style={[styles.cells, stacked ? styles.stacked : null]}>
      {RESULTS.map((value) => {
        const on = result?.result === value;
        const color = resultColor(p, value);
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={`${RESULT_LABELS[value]}: ${item.text}`}
            accessibilityState={{ checked: on }}
            onPress={() => {
              if (!on) hapticSelection();
              onAnswer(item, value);
            }}
            style={[styles.cell, stacked ? styles.cellStacked : null, { backgroundColor: on ? color : p.well, borderColor: on ? color : p.rule }]}
          >
            <Text style={[styles.glyph, { color: on ? p.onAccent : p.ink }]}>{RESULT_GLYPHS[value]}</Text>
            <Text style={[styles.cellText, { color: on ? p.onAccent : p.ink }]}>{RESULT_LABELS[value]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function DeficientDetails({ item, result, onSeverity, onNote }: Pick<Props, 'item' | 'result' | 'onSeverity' | 'onNote'>) {
  const { p } = useFlareTheme();
  return (
    <View style={styles.details}>
      <View accessibilityRole="radiogroup" accessibilityLabel={`Severity for ${item.text}`} style={styles.severities}>
        {SEVERITIES.map((s) => {
          const on = result?.severity === s;
          return (
            <Pressable
              key={s}
              accessibilityRole="radio"
              accessibilityLabel={`${SEVERITY_LABELS[s]} severity`}
              accessibilityState={{ checked: on }}
              onPress={() => {
                if (!on) hapticSelection();
                onSeverity(item, s);
              }}
              style={[styles.chip, { backgroundColor: on ? p.deficient : p.panel, borderColor: on ? p.deficient : p.rule }]}
            >
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{SEVERITY_LABELS[s]}</Text>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        accessibilityLabel={`Note for ${item.text}`}
        placeholder="What did you find?"
        placeholderTextColor={p.muted}
        value={result?.note ?? ''}
        onChangeText={(t) => onNote(item, t)}
        multiline
        maxLength={500}
        style={[styles.note, { color: p.ink, backgroundColor: p.panel, borderColor: p.rule }]}
      />
    </View>
  );
}

function ResultRowBase(props: Props) {
  const { p } = useFlareTheme();
  const { item, result, carried } = props;
  return (
    <View style={[styles.row, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Text style={[styles.text, { color: p.ink }]}>{item.text}</Text>
      {carried ? (
        <View style={styles.carried} accessible accessibilityLabel={`Open from ${carried.foundOn}, ${carried.severity} severity`}>
          <SeverityTag severity={carried.severity} />
          <Text style={[styles.carriedText, tabular, { color: p.muted }]}>Open since {carried.foundOn}</Text>
        </View>
      ) : null}
      <ResultCells item={item} result={result} onAnswer={props.onAnswer} />
      {result?.result === 'deficient' ? <DeficientDetails item={item} result={result} onSeverity={props.onSeverity} onNote={props.onNote} /> : null}
    </View>
  );
}

export const ResultRow = memo(ResultRowBase);

const styles = StyleSheet.create({
  row: { borderBottomWidth: StyleSheet.hairlineWidth, borderStartWidth: StyleSheet.hairlineWidth, borderEndWidth: StyleSheet.hairlineWidth, padding: space.l },
  text: { fontSize: 19, lineHeight: 26, fontWeight: '600', marginBottom: space.m },
  carried: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m, flexWrap: 'wrap' },
  carriedText: { fontSize: 14 },
  cells: { flexDirection: 'row', gap: space.s },
  stacked: { flexDirection: 'column' },
  cell: { flex: 1, minHeight: RESULT_TARGET, borderWidth: 1.5, borderRadius: RADIUS, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  cellStacked: { flex: 0, alignSelf: 'stretch' },
  glyph: { fontFamily: fonts.display, fontSize: 22, fontWeight: '800', lineHeight: 24 },
  cellText: { fontSize: 15, fontWeight: '700', textAlign: 'center' },
  details: { marginTop: space.m, gap: space.m },
  severities: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.l, borderWidth: 1.5, borderRadius: RADIUS },
  chipText: { fontSize: 16, fontWeight: '700' },
  note: { minHeight: 72, borderWidth: 1, borderRadius: RADIUS, padding: space.m, fontSize: 17, textAlignVertical: 'top' },
});
