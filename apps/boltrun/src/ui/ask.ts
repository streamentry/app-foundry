import { Alert } from 'react-native';
import { usePreventRemove } from 'expo-router';
import { ASK } from '../words.ts';

type Pair = readonly [title: string, body: string];
export const tell = ([title, body]: Pair): void => Alert.alert(title, body);

/** Before anything that cannot be taken back. */
export const ask = ([title, body]: Pair, yes: string, go: () => void, harm = true): void =>
  Alert.alert(title, body, [
    { text: ASK.cancel, style: 'cancel' },
    { text: yes, style: harm ? 'destructive' : 'default', onPress: go },
  ]);

/** Holds the page while something on it is not saved. The result lets go of it, for leaving on purpose. */
export function useUnsaved(unsaved: boolean): () => void {
  const release = usePreventRemove(unsaved, ({ repeat }) =>
    ask(ASK.unsaved, ASK.leave, () => {
      release();
      repeat();
    }),
  );
  return release;
}
