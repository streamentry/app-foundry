import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { ALERT } from '../strings.ts';

/** Asks before unsaved changes are lost. Call the returned function right before leaving on purpose. */
export function useLeaveGuard(unsaved: boolean): () => void {
  const leave = usePreventRemove(unsaved, ({ repeat }) => {
    Alert.alert(ALERT.discard, ALERT.discardBody, [
      { text: ALERT.keep, style: 'cancel' },
      {
        text: ALERT.leave,
        style: 'destructive',
        onPress: () => {
          leave();
          repeat();
        },
      },
    ]);
  });
  return leave;
}
