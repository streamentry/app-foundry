import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';

/**
 * Asks before a changed form is left by swipe, header or the system's back. The returned function lets the page go
 * without the question: call it once the form is saved, right before leaving.
 */
export function useUnsaved(changed: boolean): () => void {
  const letGo = usePreventRemove(changed, ({ repeat }) =>
    Alert.alert('Leave without saving?', 'What you changed here will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Leave',
        style: 'destructive',
        onPress: () => {
          letGo();
          repeat();
        },
      },
    ]),
  );
  return letGo;
}
