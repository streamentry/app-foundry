import { Alert } from 'react-native';
import { ALERT } from '../strings.ts';

/** The system's own question before anything that is hard to take back. */
export function confirm(
  [title, body]: readonly string[],
  yes: string,
  onYes: () => void,
  destructive = true,
): void {
  Alert.alert(title ?? '', body, [
    { text: ALERT.cancel, style: 'cancel' },
    { text: yes, style: destructive ? 'destructive' : 'default', onPress: onYes },
  ]);
}

/** A question with more than one way on, and always a way back. */
export function choose(
  [title, body]: readonly string[],
  ways: readonly { readonly text: string; readonly go: () => void }[],
): void {
  Alert.alert(title ?? '', body, [
    ...ways.map(({ text, go }) => ({ text, onPress: go })),
    { text: ALERT.cancel, style: 'cancel' as const },
  ]);
}

export const tell = ([title, body]: readonly string[]): void => Alert.alert(title ?? '', body);
