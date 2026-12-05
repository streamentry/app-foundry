import * as Haptics from 'expo-haptics';

/**
 * Haptics are an enhancement only: devices without a haptic engine, or with system haptics turned off, do
 * nothing, and a failed call must never block a save, so rejections are ignored.
 */
const ignore = (): void => undefined;

/** A choice changed (segmented or radio-style selection). */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}

/** A record was saved. Never used for errors or ordinary taps. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}
