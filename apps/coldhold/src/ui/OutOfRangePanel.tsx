import { StyleSheet, Text, View } from 'react-native';
import { STATUS_WORDS, type ReadingStatus } from '../domain/readings.ts';
import type { ActionOption } from '../domain/corrective.ts';
import { describeLimits } from '../domain/units.ts';
import type { TempScale } from '../domain/temperature.ts';
import { showTemp } from './numbers.ts';
import type { HoldUnit } from '../domain/units.ts';
import { StatusTag } from './components';
import { Choice, Field } from './forms';
import { fonts, space, useHoldTheme } from './theme.ts';

/** Shown when the typed value is outside the unit's band: the corrective action cannot be skipped. */
export function OutOfRangePanel({ unit, status, scale, actions, actionId, onAction, note, onNote }: {
  unit: HoldUnit; status: ReadingStatus; scale: TempScale; actions: readonly ActionOption[];
  actionId: string | null; onAction: (id: string) => void; note: string; onNote: (v: string) => void;
}) {
  const { p } = useHoldTheme();
  const labels = Object.fromEntries(actions.map((a) => [a.id, a.label]));
  const limits = describeLimits(unit, (t) => showTemp(t, scale));
  return (
    <View style={[styles.panel, { borderColor: p.out, backgroundColor: p.panel }]}>
      <StatusTag status="out" word={STATUS_WORDS[status].toUpperCase()} />
      <Text style={[styles.title, { color: p.ink }]}>Out of range — what did you do?</Text>
      <Text style={[styles.limits, { color: p.muted }]}>Limits for {unit.name}: {limits}. Choose an action to save this reading.</Text>
      {actions.length === 0 ? (
        <Text style={[styles.limits, { color: p.out }]}>There are no corrective actions yet. Add one under Settings, Corrective actions.</Text>
      ) : (
        <Choice label="Corrective action" options={actions.map((a) => a.id)} value={actionId} onChange={onAction} labels={labels} />
      )}
      <Field label="Note (optional)" value={note} onChangeText={onNote} placeholder="What happened, who was told" multiline maxLength={300} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: 2, borderRadius: 12, padding: space.l, marginTop: space.l, gap: space.s },
  title: { fontFamily: fonts.body, fontSize: 22, lineHeight: 28, fontWeight: '800' },
  limits: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginBottom: space.s },
});
