import { StyleSheet, Text, View } from 'react-native';
import { DUE_WORD, type DueStatus } from '../domain/site.ts';
import { RESULT_GLYPHS, RESULT_LABELS, SEVERITY_LABELS, type ResultValue, type Severity } from '../domain/types.ts';
import { dueColor, fonts, RADIUS, resultColor, space, useFlareTheme } from './theme';

/** Severity as a word. Every severity sits on the deficiency colour because red marks deficiencies only. */
export function SeverityTag({ severity }: { severity: Severity }) {
  const { p } = useFlareTheme();
  return (
    <View accessible accessibilityLabel={`${SEVERITY_LABELS[severity]} severity`} style={[styles.tag, { borderColor: p.deficient }]}>
      <View style={[styles.bar, { backgroundColor: p.deficient, width: severity === 'critical' ? 9 : severity === 'major' ? 6 : 3 }]} />
      <Text style={[styles.tagText, { color: p.deficient }]}>{SEVERITY_LABELS[severity].toUpperCase()}</Text>
    </View>
  );
}

/** Schedule status in words. Only ink, accent and muted are used, never red. */
export function DueTag({ status }: { status: DueStatus }) {
  const { p } = useFlareTheme();
  const c = dueColor(p, status);
  return (
    <View style={[styles.tag, { borderColor: c, borderWidth: status === 'overdue' ? 2 : 1 }]}>
      <Text style={[styles.tagText, { color: c, fontWeight: status === 'overdue' ? '800' : '700' }]}>{DUE_WORD[status]}</Text>
    </View>
  );
}

/** A result shown as glyph plus word. */
export function ResultTag({ result }: { result: ResultValue | null }) {
  const { p } = useFlareTheme();
  const c = result ? resultColor(p, result) : p.muted;
  const text = result ? `${RESULT_GLYPHS[result]} ${RESULT_LABELS[result]}` : 'Not checked';
  return <Text style={[styles.result, { color: c }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  tag: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 2, overflow: 'hidden', alignSelf: 'flex-start' },
  bar: { alignSelf: 'stretch' },
  tagText: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 1.2, paddingHorizontal: 7, paddingVertical: 3 },
  result: { fontSize: 15, fontWeight: '700', borderRadius: RADIUS, paddingVertical: space.xs },
});
