import { AccessibilityInfo, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';

const ignore = (): void => undefined;
export const tapped = (): void => {
  Haptics.selectionAsync().catch(ignore);
};
export const succeeded = (): void => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
};
export const say = (text: string): void => AccessibilityInfo.announceForAccessibility(text);
/** The phone refused the write. What is on screen is still what is saved. */
export const notSaved = (): void =>
  Alert.alert('Not saved', 'Free up storage on this phone, then try again.');
