import { useCallback } from 'react';
import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';

/** Asks before a page with unsaved text is left. The returned function lets the page go after it was saved. */
export function useUnsaved(unsaved: boolean): () => void {
  const release = usePreventRemove(unsaved, ({ repeat }) => {
    const leave = (): void => {
      release();
      repeat();
    };
    Alert.alert('Discard this?', 'What you typed here has not been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: leave },
    ]);
  });
  return useCallback(() => release(), [release]);
}
