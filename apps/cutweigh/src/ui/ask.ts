import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { CONFIRM } from '../words.ts';

/** The system's own question. `hard` marks an answer that cannot be taken back. */
export function ask(
  title: string,
  body: string,
  yes: string,
  onYes: () => void,
  hard = false,
): void {
  Alert.alert(title, body, [
    { text: CONFIRM.cancel, style: 'cancel' },
    { text: yes, style: hard ? 'destructive' : 'default', onPress: onYes },
  ]);
}
export const tell = (title: string, body?: string): void => Alert.alert(title, body);

/** Asks before typed work is lost. The function that comes back lets the page go on purpose. */
export function useStay(unsaved: boolean): () => void {
  const letGo = usePreventRemove(unsaved, ({ repeat }) => {
    Alert.alert(CONFIRM.leave, CONFIRM.leaveBody, [
      { text: CONFIRM.stay, style: 'cancel' },
      {
        text: CONFIRM.leaveYes,
        style: 'destructive',
        onPress: () => {
          letGo();
          repeat();
        },
      },
    ]);
  });
  return letGo;
}
