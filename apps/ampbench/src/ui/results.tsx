import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  deviceDecimalSeparator, localizeDecimals, VERDICT_TEXT, type Calculation, type OutputLine, type Verdict,
} from '../domain/index.ts';
import { SectionLabel } from './components';
import { fonts, smallCaps, space, tabular, useBenchTheme, useRuleHeight } from './theme';

const SEP = deviceDecimalSeparator();
const local = (text: string): string => localizeDecimals(text, SEP);

/** One result: label, the figure at 3 significant figures, and the exact value on tap. */
export function ResultBlock({ output }: { output: OutputLine }) {
  const { p } = useBenchTheme();
  const [exact, setExact] = useState(false);
  const unit = output.unit ? ` ${output.unit}` : '';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${output.label}: ${local(output.shown)}${unit}`}
      accessibilityHint={exact ? 'Hides the unrounded value' : 'Shows the unrounded value'}
      onPress={() => setExact((v) => !v)}
      style={[styles.result, { backgroundColor: p.panel, borderColor: p.rule }]}
    >
      <Text style={[styles.resultLabel, { color: p.muted }]}>{output.label}</Text>
      <Text style={[output.primary ? styles.heroValue : styles.value, tabular, { color: p.ink }]}>
        {local(output.shown)}
        <Text style={[styles.unitText, smallCaps, { color: p.muted }]}>{unit}</Text>
      </Text>
      {exact ? <Text style={[styles.exact, { color: p.muted }]}>{`Exact: ${local(output.exact)}${unit}`}</Text> : null}
    </Pressable>
  );
}

/** Verdict in words with a solid bar; colour is never the only signal. */
export function VerdictTag({ verdict }: { verdict: Verdict }) {
  const { p } = useBenchTheme();
  const c = verdict === 'within' ? p.ok : p.over;
  return (
    <View accessibilityRole="text" accessibilityLabel={VERDICT_TEXT[verdict]} style={[styles.tag, { borderColor: c }]}>
      <View style={[styles.tagBar, { backgroundColor: c }]} />
      <Text style={[styles.tagText, { color: c }]}>{VERDICT_TEXT[verdict]}</Text>
    </View>
  );
}

/** Notebook page: each line of working sits on a hairline rule. */
export function WorkingPaper({ lines }: { lines: readonly string[] }) {
  const { p } = useBenchTheme();
  const ruleHeight = useRuleHeight();
  return (
    <View style={[styles.paper, { backgroundColor: p.well, borderColor: p.rule }]}>
      {lines.map((line, i) => (
        <View key={`${i}-${line}`} style={[styles.ruled, { minHeight: ruleHeight, borderBottomColor: p.rule }]}>
          <Text style={[styles.line, { color: i % 3 === 2 ? p.ink : p.muted, lineHeight: ruleHeight - 2 }]}>{local(line)}</Text>
        </View>
      ))}
    </View>
  );
}

/** Results first (heroes, then secondary), verdict, then the full working and its basis. */
export function CalculationView({ calculation, showInputs = false }: { calculation: Calculation; showInputs?: boolean }) {
  const { p } = useBenchTheme();
  const heroes = calculation.outputs.filter((o) => o.primary);
  const others = calculation.outputs.filter((o) => !o.primary);
  const lines = calculation.outputs.flatMap((o) => [o.formula, o.substitution, o.rounding]);
  return (
    <View>
      {heroes.map((o) => <ResultBlock key={o.symbol} output={o} />)}
      {calculation.verdict ? <VerdictTag verdict={calculation.verdict} /> : null}
      {others.map((o) => <ResultBlock key={o.symbol} output={o} />)}
      {showInputs ? (
        <View style={styles.inputs}>
          {calculation.inputs.map((i) => (
            <Text key={i.label} style={[styles.inputLine, { color: p.muted }]}>{`${i.label}: ${i.entered}${i.unit ? ` ${i.unit}` : ''}`}</Text>
          ))}
        </View>
      ) : null}
      <SectionLabel>Working</SectionLabel>
      <WorkingPaper lines={lines} />
      <Text style={[styles.basis, { color: p.muted }]}>{calculation.basis}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  result: { borderWidth: 1, borderRadius: 8, padding: space.l, marginBottom: space.s },
  resultLabel: { fontFamily: fonts.body, fontSize: 14, fontWeight: '700', letterSpacing: 0.4 },
  heroValue: { fontFamily: fonts.mono, fontSize: 40, lineHeight: 50, fontWeight: '700', marginTop: space.xs },
  value: { fontFamily: fonts.mono, fontSize: 24, lineHeight: 32, fontWeight: '700', marginTop: 2 },
  unitText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
  exact: { fontFamily: fonts.mono, fontSize: 14, marginTop: space.xs },
  tag: { flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: 4, overflow: 'hidden', alignSelf: 'flex-start', marginVertical: space.s },
  tagBar: { width: 6, alignSelf: 'stretch' },
  tagText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '800', letterSpacing: 1, paddingHorizontal: space.m, paddingVertical: space.s },
  paper: { borderWidth: 1, borderRadius: 8, paddingHorizontal: space.m, paddingTop: space.xs },
  ruled: { justifyContent: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  line: { fontFamily: fonts.mono, fontSize: 14 },
  basis: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.m },
  inputs: { marginTop: space.s },
  inputLine: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21 },
});
