import { StyleSheet, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { doseOn, medicationState, type DecimalSep, type Medication } from '../domain/index.ts';
import { t } from '../i18n';
import { Row } from './components';
import { dateText, valueText } from './format';
import { MedChip } from './status';
import { space, useLabTheme } from './theme';

export const doseText = (m: Medication, today: string, sep: DecimalSep): string => {
  const dose = doseOn(m, today);
  return `${valueText(dose.mantissa, dose.decimals, sep)} ${m.doseUnit}`;
};

/** A medication: symbol, name, current dose and schedule, and Active or Stopped in words. */
export function MedicationRow({ medication, today, sep, onPress }: { medication: Medication; today: string; sep: DecimalSep; onPress: () => void }) {
  const { p } = useLabTheme();
  const state = medicationState(medication, today);
  const sub = [doseText(medication, today, sep), medication.schedule].filter(Boolean).join(' · ');
  const span = medication.endDate ? t.dateRange(dateText(medication.startDate), dateText(medication.endDate)) : t.sinceDate(dateText(medication.startDate));
  return (
    <Row
      icon="medical"
      title={medication.name}
      subtitle={`${sub}. ${span}`}
      accessibilityLabel={t.medicationSpoken(medication.name, sub, t.medStateSpoken[state], span)}
      hint={t.medicationRowHint}
      onPress={onPress}
      trailing={<View style={styles.chip}><MedChip state={state} /><Icon name="chevronRight" size={16} color={p.muted} /></View>}
    />
  );
}


const styles = StyleSheet.create({ chip: { alignItems: 'flex-end', gap: space.xs }, line: { fontSize: 14 } });
