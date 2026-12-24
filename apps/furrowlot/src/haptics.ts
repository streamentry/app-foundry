import * as Haptics from 'expo-haptics';

const ignore = (): void => undefined;
export const tick = (): void => {
  Haptics.selectionAsync().catch(ignore);
};
export const saved = (): void => {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
};
