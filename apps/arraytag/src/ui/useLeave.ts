import { useEffect, useRef } from 'react';
import { Alert, AppState } from 'react-native';
import { usePreventRemove } from 'expo-router';

/** Runs `keep` when the page goes away or the app is put aside: for text that is kept without a question. */
export function useKeepOnLeave(keep: () => void): void {
  const latest = useRef(keep);
  useEffect(() => {
    latest.current = keep;
  });
  useEffect(() => {
    const aside = AppState.addEventListener('change', (state) => {
      if (state !== 'active') latest.current();
    });
    return () => {
      aside.remove();
      latest.current();
    };
  }, []);
}

/** For pages with a Save button: asks before entries are lost. Call what it returns just before leaving on purpose. */
export function useAskOnLeave(unsaved: boolean): () => void {
  const allow = usePreventRemove(unsaved, ({ repeat }) =>
    Alert.alert('Leave without saving?', 'What you entered here is not saved yet.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: repeat },
    ]),
  );
  return allow;
}
