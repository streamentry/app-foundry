import * as Haptics from 'expo-haptics';

/**
 * Haptics are an enhancement only: devices without a haptic engine do nothing, and a failed call must
 * never block a save, so rejections are ignored. Used for selection changes and successful saves only.
 */
const ignore = (): void => undefined;

/** A choice changed (aircraft switched, toggle flipped, item ticked). */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}

/** A record was saved. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}
