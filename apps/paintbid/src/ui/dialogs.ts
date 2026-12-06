import { Alert } from 'react-native';

/** A native confirmation. Resolves true only when the painter taps the confirm button. */
export const ask = (title: string, message: string, confirm: string, destructive = true): Promise<boolean> => new Promise<boolean>((resolve) => Alert.alert(
  title, message,
  [{ text: 'Cancel', style: 'cancel', onPress: () => resolve(false) }, { text: confirm, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) }],
  { cancelable: true, onDismiss: () => resolve(false) },
));
