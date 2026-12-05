import * as Haptics from 'expo-haptics';

/**
 * Native haptic feedback for the few moments where iOS and Android apps usually give it.
 * Haptics are an enhancement only: devices without a haptic engine, or with system haptics
 * turned off, do nothing, and a failed call must never block a save, so rejections are ignored.
 * Used for selection changes and successful saves only, never for errors or every tap.
 */
const ignore = (): void => undefined;

/** A choice changed (segmented/radio-style selection). */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}

/** A reading, unit or task was saved. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}
