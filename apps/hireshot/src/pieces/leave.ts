import { useCallback, useState } from 'react';
import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { latch } from '../core/latch.ts';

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

/** For buttons that save and then close their page: a second touch does nothing. */
export const useLatch = (): ((work: () => boolean) => boolean) => useState(latch)[0];

/** Keeps a page in front while it is busy with a file. */
export const useStay = (busy: boolean): (() => void) => usePreventRemove(busy, () => undefined);
