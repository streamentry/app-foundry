import { Alert } from 'react-native';

/** Destructive confirmation. Runs `action`, and reports a failure through `onError`. */
export function confirmDestructive(opts: {
  title: string; text: string; button: string; action: () => Promise<void>; onError: (message: string) => void;
}): void {
  Alert.alert(opts.title, opts.text, [
    { text: 'Cancel', style: 'cancel' },
    {
      text: opts.button, style: 'destructive', onPress: () => {
        opts.action().catch((e: unknown) => opts.onError(e instanceof Error ? e.message : 'That could not be done.'));
      },
    },
  ]);
}

/** Tells the user why something cannot be deleted. */
export function explainBlocked(title: string, text: string): void {
  Alert.alert(title, text);
}
