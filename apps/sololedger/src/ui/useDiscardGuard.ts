import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';

/**
 * Blocks leaving a form while `changed` is true and asks before discarding. Returns `allowLeave`, which lets an
 * intentional save or delete through; call it right before navigating away.
 */
export function useDiscardGuard(changed: boolean): () => void {
  const allowLeave = usePreventRemove(changed, ({ repeat }) => {
    Alert.alert('Discard changes?', 'Your changes to this entry are not saved.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          allowLeave();
          repeat();
        },
      },
    ]);
  });
  return allowLeave;
}
