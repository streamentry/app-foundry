import { AccessibilityInfo } from 'react-native';
import * as Haptics from 'expo-haptics';

/**
 * Native haptic feedback for the few moments where iOS and Android apps usually give it.
 * Haptics are an enhancement only: devices without a haptic engine, or with system haptics
 * turned off, do nothing, and a failed call must never block a save, so rejections are ignored.
 */
const ignore = (): void => undefined;

/** A choice changed (segmented/radio-style selection). */
export function hapticSelection(): void {
  Haptics.selectionAsync().catch(ignore);
}

/** A record was saved or a purchase completed. */
export function hapticSuccess(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
}

/** Speaks a short message to VoiceOver or TalkBack once, without moving focus. */
export function announce(message: string): void {
  AccessibilityInfo.announceForAccessibility(message);
}
