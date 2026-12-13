import * as Haptics from 'expo-haptics';

/** Haptics are an enhancement only: a failed call is ignored and never blocks play. */
const ignore = (): void => undefined;

/** A mode or option changed (notes on/off, a setting). */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}

/** The puzzle was solved. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}
