import { useCallback, useRef } from 'react';
import { Alert } from 'react-native';
import { router, usePreventRemove } from 'expo-router';

/**
 * Leaving a form. Unsaved text is asked about; `saveAndLeave` saves once, however often it is touched, and goes back only
 * when the saving worked.
 */
export function useLeaving(unsaved: boolean): (save: () => boolean, exit?: () => void) => void {
  const letGo = usePreventRemove(unsaved, ({ repeat }) =>
    Alert.alert('Leave without saving?', 'What you entered here is lost.', [
      { text: 'Stay', style: 'cancel' },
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
  const done = useRef(false);
  return useCallback(
    (save, exit = () => router.back()) => {
      if (done.current || !save()) return;
      done.current = true;
      letGo();
      exit();
    },
    [letGo],
  );
}
