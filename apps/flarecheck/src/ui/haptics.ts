import * as Haptics from 'expo-haptics';

/**
 * Haptics only for a changed selection and for a successful save. They are an enhancement: devices without a
 * haptic engine do nothing, and a failed call must never block a save, so rejections are ignored.
 */
const ignore = (): void => undefined;

/** A choice changed (a result button, a severity). */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}

/** A record was saved. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}
