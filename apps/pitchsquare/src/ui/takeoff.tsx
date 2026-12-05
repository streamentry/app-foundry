import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Job, Plane } from '../domain/model';
import { LINEAR_KEYS, LINEAR_LABELS } from '../domain/model';
import { pitchLabel, planeFormula, slopeFactor, slopedAreaCs, totalsFormulas, type RoofTotals } from '../domain/roof';
import { formatCenti, formatLength, formatPercent, formatRun } from '../domain/units';
import { DoubleRule } from './components';
import { fonts, MIN_TARGET, RADIUS, space, tabular, usePitchTheme } from './theme';

/**
 * Pitch triangle drawn at the plane's actual rise-to-run ratio (rise per 12 of run), from Views only.
 * Decorative: the pitch is always also written as text.
 */
export function PitchGlyph({ rise }: { rise: number }) {
  const { p } = usePitchTheme();
  const scale = Math.min(3, 26 / Math.max(rise, 1));
  const run = 12 * scale;
  return (
    <View style={styles.glyph} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ width: run, alignItems: 'flex-end' }}>
        {rise > 0 ? (
          <View style={{ width: 0, height: 0, borderStartWidth: run, borderBottomWidth: rise * scale, borderStartColor: 'transparent', borderBottomColor: p.accent }} />
        ) : null}
        <View style={{ width: run, height: 2, backgroundColor: p.ink }} />
      </View>
    </View>
  );
}

/** One takeoff row: glyph, name and size on the leading side, sloped area on the trailing side. */
export function PlaneRow({ plane, job, onPress }: { plane: Plane; job: Job; onPress: () => void }) {
  const { p } = usePitchTheme();
  const size = `${formatLength(plane.lengthT, job.units)} × ${formatLength(plane.widthT, job.units)}`;
  const area = formatCenti(slopedAreaCs(plane));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${plane.name}. ${size}. Pitch ${pitchLabel(plane.rise)}, slope factor ${slopeFactor(plane.rise).toFixed(4)}. Sloped area ${area} square feet.`}
      accessibilityHint="Edit this plane"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : p.panel }]}
    >
      <PitchGlyph rise={plane.rise} />
      <View style={styles.rowMain}>
        <Text style={[styles.rowName, { color: p.ink }]}>{plane.name}</Text>
        <Text style={[styles.rowMeta, tabular, { color: p.muted }]}>{size}</Text>
        <Text style={[styles.rowMeta, tabular, { color: p.muted }]}>{`Pitch ${pitchLabel(plane.rise)} · factor ${slopeFactor(plane.rise).toFixed(4)}`}</Text>
      </View>
      <View style={styles.rowEnd}>
        <Text style={[styles.rowArea, tabular, { color: p.ink }]}>{area}</Text>
        <Text style={[styles.rowMeta, { color: p.muted }]}>sq ft</Text>
      </View>
    </Pressable>
  );
}

function Figure({ label, value, big = false }: { label: string; value: string; big?: boolean }) {
  const { p } = usePitchTheme();
  return (
    <View style={styles.figure} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[big ? styles.figureLabelBig : styles.figureLabel, { color: p.ink }]}>{label}</Text>
      <Text style={[big ? styles.figureBig : styles.figureValue, tabular, { color: big ? p.total : p.ink }]}>{value}</Text>
    </View>
  );
}

/** The ruled summary block: double rule on top, squares with waste as the large figure, and the formulas beneath. */
export function SummaryBlock({ job, totals }: { job: Job; totals: RoofTotals }) {
  const { p } = usePitchTheme();
  const { linear } = totals;
  return (
    <View style={[styles.summary, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <DoubleRule />
      <Figure label="Sloped area" value={`${formatCenti(totals.areaCs)} sq ft`} />
      <Figure label="Squares" value={formatCenti(totals.squaresCenti)} />
      <Figure label={`With ${formatPercent(job.wasteBp)} waste`} value={formatCenti(totals.squaresWasteCenti)} big />
      <Figure label={`Bundles at ${job.bundlesTenths / 10} per square`} value={String(totals.bundles)} />
      <Figure label="Starter (eaves + rakes)" value={formatRun(linear.starterT, job.units)} />
      <Figure label="Ridge cap (ridges + hips)" value={formatRun(linear.ridgeCapT, job.units)} />
      {totalsFormulas(job, totals).map((f) => <Text key={f} style={[styles.formula, tabular, { color: p.muted }]}>{f}</Text>)}
    </View>
  );
}

/** Job-level linear measures with a link to edit them. */
export function LinearList({ job }: { job: Job }) {
  const { p } = usePitchTheme();
  return (
    <View style={[styles.linear, { borderColor: p.rule, backgroundColor: p.panel }]}>
      {LINEAR_KEYS.map((k) => (
        <View key={k} style={styles.linearRow} accessible accessibilityLabel={`${LINEAR_LABELS[k]}: ${formatRun(job[k], job.units)}`}>
          <Text style={[styles.rowName, { color: p.ink }]}>{LINEAR_LABELS[k]}</Text>
          <Text style={[styles.figureValue, tabular, { color: p.ink }]}>{formatRun(job[k], job.units)}</Text>
        </View>
      ))}
    </View>
  );
}

export function PlaneAudit({ plane, job }: { plane: Pick<Plane, 'lengthT' | 'widthT' | 'rise'>; job: Pick<Job, 'units'> }) {
  const { p } = usePitchTheme();
  return <Text style={[styles.formula, tabular, { color: p.muted }]}>{planeFormula(plane, job.units)}</Text>;
}

const styles = StyleSheet.create({
  glyph: { width: 44, height: 30, justifyContent: 'flex-end', alignItems: 'flex-start' },
  row: { minHeight: MIN_TARGET + 20, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.m, paddingHorizontal: space.m, borderBottomWidth: StyleSheet.hairlineWidth },
  rowMain: { flex: 1 },
  rowEnd: { alignItems: 'flex-end' },
  rowName: { fontSize: 17, fontWeight: '600' },
  rowMeta: { fontSize: 14, lineHeight: 20 },
  rowArea: { fontSize: 20, fontWeight: '700' },
  summary: { borderWidth: 1, borderRadius: RADIUS, padding: space.m, gap: space.s },
  figure: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.m, flexWrap: 'wrap' },
  figureLabel: { fontSize: 16, flexShrink: 1 },
  figureLabelBig: { fontFamily: fonts.display, fontSize: 18, fontWeight: '700', flexShrink: 1 },
  figureValue: { fontSize: 17, fontWeight: '600' },
  figureBig: { fontFamily: fonts.display, fontSize: 32, fontWeight: '700' },
  formula: { fontSize: 13, lineHeight: 19 },
  linear: { borderWidth: 1, borderRadius: RADIUS, paddingHorizontal: space.m, paddingVertical: space.s },
  linearRow: { minHeight: 36, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.m },
});
