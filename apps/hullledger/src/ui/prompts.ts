import { Alert } from 'react-native';
import { checkMeter, formatHours, type DateKey, type MeterPoint } from '../domain';

export type MeterDecision = 'save' | 'save-reset' | 'cancel';

/**
 * Checks a meter value before saving. Going backwards needs the owner to confirm a meter
 * replacement or reset; a value higher than a later reading is refused with an explanation.
 */
export async function decideMeter(
  points: readonly MeterPoint[],
  candidate: { id: string; date: DateKey; tenths: number },
  source: MeterPoint['source'],
  alreadyReset: boolean,
): Promise<MeterDecision> {
  const plain = checkMeter(points, { ...candidate, reset: false }, source);
  if (plain.ok) return 'save';
  if (plain.kind === 'below-earlier') {
    const asReset = checkMeter(points, { ...candidate, reset: true }, source);
    if (!asReset.ok) {
      Alert.alert('Hours conflict with a later reading', `On ${asReset.other.date} the meter read ${formatHours(asReset.other.tenths)} h. Check the date and hours.`);
      return 'cancel';
    }
    if (alreadyReset) return 'save-reset';
    return new Promise((resolve) => Alert.alert(
      'Meter lower than before',
      `On ${plain.other.date} the meter read ${formatHours(plain.other.tenths)} h. Engine hours do not go backwards unless the meter was replaced or reset.\n\nIf it was, HullLedger keeps counting from ${formatHours(plain.other.tenths)} h — log the old meter's final reading first if you have it.`,
      [
        { text: 'Fix the number', style: 'cancel', onPress: () => resolve('cancel') },
        { text: 'Meter was reset', onPress: () => resolve('save-reset') },
      ],
      { cancelable: true, onDismiss: () => resolve('cancel') },
    ));
  }
  Alert.alert('Hours higher than a later reading', `On ${plain.other.date} the meter read ${formatHours(plain.other.tenths)} h. Check the date and hours.`);
  return 'cancel';
}

/** A plain yes/no confirmation for destructive actions. Resolves true only on the destructive choice. */
export function confirmDestructive(title: string, message: string, action: string): Promise<boolean> {
  return new Promise((resolve) => Alert.alert(
    title,
    message,
    [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}
