import { StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { CLAIM_STATUS_LABELS, SESSION_STATUS_LABELS, type ClaimStatus, type SessionStatus } from '../domain/index.ts';
import { CLAIM_ICON, claimColor, RADIUS, SESSION_ICON, sessionColor, useUnitTheme } from './theme';

function Chip({ word, icon, color }: { word: string; icon: IconName; color: string }) {
  return (
    <View accessible accessibilityLabel={`Status: ${word}`} style={[styles.chip, { borderColor: color }]}>
      <Icon name={icon} size={14} color={color} weight="bold" />
      <Text style={[styles.text, { color }]}>{word.toUpperCase()}</Text>
    </View>
  );
}

/** Status as a symbol and a word in a bordered chip. Colour is a hint, never the only signal. */
export function SessionChip({ status }: { status: SessionStatus }) {
  const { p } = useUnitTheme();
  return <Chip word={SESSION_STATUS_LABELS[status]} icon={SESSION_ICON[status]} color={sessionColor(p, status)} />;
}

export function ClaimChip({ status }: { status: ClaimStatus }) {
  const { p } = useUnitTheme();
  return <Chip word={CLAIM_STATUS_LABELS[status]} icon={CLAIM_ICON[status]} color={claimColor(p, status)} />;
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: RADIUS.chip, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700', letterSpacing: 0.9 },
});
