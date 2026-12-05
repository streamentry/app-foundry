import { StyleSheet, Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { formatClock } from '../src/domain/dates.ts';
import { isOut } from '../src/domain/readings.ts';
import { formatTemp } from '../src/domain/temperature.ts';
import { describeLimits, hasLimits } from '../src/domain/units.ts';
import { useHold } from '../src/state/AppState';
import { Banner, Body, Button, Screen, StatusTag } from '../src/ui/components';
import { Field } from '../src/ui/forms';
import { Keypad } from '../src/ui/Keypad';
import { OutOfRangePanel } from '../src/ui/OutOfRangePanel';
import { RecheckPrompt } from '../src/ui/RecheckPrompt';
import { useRecordForm } from '../src/ui/useRecordForm.ts';
import { fonts, space, useHoldTheme } from '../src/ui/theme.ts';

export default function Record() {
  const { p } = useHoldTheme();
  const { unitId } = useLocalSearchParams<{ unitId?: string }>();
  const { units, actions, scale } = useHold();
  const unit = units.find((u) => u.id === unitId);
  const f = useRecordForm(unit);

  if (!unit) return <Screen><Body>This unit is no longer on the board.</Body></Screen>;
  if (!hasLimits(unit)) {
    return (
      <Screen footer={<Button label="Set limits" onPress={() => router.replace({ pathname: '/unit-form', params: { id: unit.id } })} />}>
        <Banner tone="error" text={`Set a temperature limit for ${unit.name} before recording a reading.`} />
      </Screen>
    );
  }
  if (f.saved) {
    return <Screen><Stack.Screen options={{ title: unit.name }} /><RecheckPrompt reading={f.saved} unitName={unit.name} scale={scale} onDone={() => router.back()} /></Screen>;
  }
  const limits = describeLimits(unit, (t) => formatTemp(t, scale));
  return (
    <Screen footer={<Button label={f.out ? 'Save out-of-range reading' : 'Save reading'} onPress={() => void f.save()} disabled={!f.ready || f.saving}
      hint={f.out && f.action === '' ? 'Choose a corrective action first' : undefined} />}>
      <Stack.Screen options={{ title: unit.name }} />
      {f.error ? <Banner tone="error" text={f.error} onDismiss={() => f.setError(null)} /> : null}
      <Text style={[styles.limits, { color: p.muted }]}>Limits: {limits}</Text>
      {f.last && isOut(f.last.status) ? (
        <Banner text={`Recheck of the ${formatTemp(f.last.tenths, scale)} reading at ${formatClock(f.last.takenAt)} by ${f.last.initials}. A reading inside the limits clears the alert.`} />
      ) : null}
      <Keypad text={f.text} onChange={f.setText} scaleLabel={`°${scale}`} />
      <View style={styles.status} accessibilityLiveRegion="polite">
        {f.status === 'ok' ? <StatusTag status="ok" word="IN RANGE" /> : null}
        {f.text !== '' && f.tenths === null ? <Text style={[styles.limits, { color: p.muted }]}>Keep typing, or enter a temperature between -60 and 300 °C.</Text> : null}
      </View>
      {f.out && f.status ? (
        <OutOfRangePanel unit={unit} status={f.status} scale={scale} actions={actions} actionId={f.actionId} onAction={f.setActionId} note={f.note} onNote={f.setNote} />
      ) : null}
      <View style={styles.initials}>
        <Field label="Your initials" value={f.initials} onChangeText={f.setInitialsText} maxLength={4} autoCapitalize="characters" autoCorrect={false}
          help="Saved on this device and added to every reading and tick you make." />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  limits: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginBottom: space.m },
  status: { minHeight: 32, marginTop: space.m, gap: space.s },
  initials: { marginTop: space.l },
});
