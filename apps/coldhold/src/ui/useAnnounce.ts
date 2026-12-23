import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** Long enough to type the next digit, so VoiceOver says the number once instead of every step on the way to it. */
const PAUSE_MS = 500;

/**
 * Has VoiceOver say `text` once it stops changing, after the key that was just pressed. Android reads changes by itself through
 * `accessibilityLiveRegion`, which React Native does not support on iOS.
 */
export function useAnnounce(text: string): void {
  const said = useRef(text);
  useEffect(() => {
    if (Platform.OS !== 'ios' || said.current === text) return;
    const timer = setTimeout(() => {
      said.current = text;
      AccessibilityInfo.announceForAccessibilityWithOptions(text, { queue: true });
    }, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);
}
