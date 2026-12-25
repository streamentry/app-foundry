import * as Haptics from 'expo-haptics';

const { Success, Warning } = Haptics.NotificationFeedbackType;
const play = (kind: Haptics.NotificationFeedbackType) => (): void => {
  // Not every phone can.
  Haptics.notificationAsync(kind).catch(() => undefined);
};
export const landed = play(Success);
export const heldBack = play(Warning);
