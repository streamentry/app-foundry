import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { BAND_LABELS, MED_STATE_LABELS, type Band, type MedState } from '../domain/index.ts';
import { BAND_ICON, bandColor, RADIUS, useLabTheme } from './theme';

/** Status as a symbol and a word in a bordered chip. Colour is a hint, never the only signal. */
export function StateChip({ icon, color, label, spoken }: { icon: IconName; color: string; label: string; spoken?: string }) {
  return (
    <View accessible accessibilityLabel={`Status: ${spoken ?? label}`} style={[styles.chip, { borderColor: color }]}>
      <Icon name={icon} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const SHORT: Readonly<Record<Band, string>> = { within: 'Within your range', above: 'Above your range', below: 'Below your range', noRange: 'No range' };

/** The short phrase is shown; the full sentence ("Above the range you entered") is spoken. The range is the user's own, so the wording stays neutral. */
export function BandChip({ band }: { band: Band }) {
  const { p } = useLabTheme();
  return <StateChip icon={BAND_ICON[band]} color={bandColor(p, band)} label={SHORT[band]} spoken={BAND_LABELS[band]} />;
}

export function MedChip({ state }: { state: MedState }) {
  const { p } = useLabTheme();
  return <StateChip icon={state === 'active' ? 'play' : 'stop'} color={state === 'active' ? p.within : p.noRange} label={MED_STATE_LABELS[state]} />;
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700', letterSpacing: 0.9 },
});

