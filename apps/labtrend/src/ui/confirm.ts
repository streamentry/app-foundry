import { Alert } from 'react-native';
import { t } from '../i18n';

/** Native confirmation. Resolves true only when the person taps the action; Cancel and dismissing resolve false. */
export function confirm(title: string, message: string, action: string, destructive = true, cancelLabel = t.cancel): Promise<boolean> {
  return new Promise<boolean>((resolve) => Alert.alert(
    title, message,
    [
      { text: cancelLabel, style: 'cancel', onPress: () => resolve(false) },
      { text: action, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ],
    { cancelable: true, onDismiss: () => resolve(false) },
  ));
}
