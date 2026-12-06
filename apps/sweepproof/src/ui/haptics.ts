import * as Haptics from 'expo-haptics';

/** Haptics are an enhancement only: a failed call must never block a save, so rejections are ignored. */
const ignore = (): void => undefined;

/** A choice changed. */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}

/** A record was saved or a visit finished. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}
