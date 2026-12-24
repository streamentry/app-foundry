import * as Haptics from 'expo-haptics';

const quietly = (work: Promise<void>): void => {
  work.catch(() => undefined); // A phone without a motor loses nothing.
};

/** One crate counted. */
export const tick = (): void => quietly(Haptics.selectionAsync());
/** A stop is in the book. */
export const thud = (): void =>
  quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
