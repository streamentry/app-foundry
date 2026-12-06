import { Alert } from 'react-native';

/** Native confirmation that resolves true only when the user picks the destructive action. */
export const confirmDestructive = (title: string, message: string, action: string): Promise<boolean> => new Promise<boolean>((resolve) => {
  Alert.alert(
    title, message,
    [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: action, style: 'destructive', onPress: () => resolve(true) }],
    { cancelable: true, onDismiss: () => resolve(false) },
  );
});

export const errorText = (e: unknown, fallback: string): string => (e instanceof Error ? e.message : fallback);
