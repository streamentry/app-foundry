import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  I18nManager,
  Platform,
  useColorScheme,
  useWindowDimensions,
} from 'react-native';

/** The table in DESIGN.md. `tests/look.test.mjs` compares the two and checks the contrast. */
export const DAY = {
  ground: '#EDF0EA',
  panel: '#FFFFFF',
  ink: '#18211B',
  soft: '#4C5850',
  line: '#CBD3CB',
  rim: '#6E7B71',
  press: '#1B5E40',
  onpress: '#FFFFFF',
  alarm: '#A2280F',
  fine: '#1F6B46',
} as const;
export type Look = Readonly<Record<keyof typeof DAY, string>>;
export const NIGHT: Look = {
  ground: '#0E1310',
  panel: '#1A211C',
  ink: '#EDF2EC',
  soft: '#A8B5AB',
  line: '#303A33',
  rim: '#7E8C82',
  press: '#8AD6AC',
  onpress: '#0E1310',
  alarm: '#FF9F88',
  fine: '#8AD6AC',
};
/** Behind the picture, by day and by night, and what is written on it. */
export const WELL = '#101411';
export const ON_WELL = '#F4F7F3';
/** Around every flag, so that it stands out on grass, concrete and at dusk. */
export const DARK_RIM = '#14110C';
export const LIGHT_RIM = '#FFFFFF';

export const useLook = (): Look => (useColorScheme() === 'dark' ? NIGHT : DAY);

export const FINGER = 48;
export const EDGE = 18;
export const WIDEST = 640;

/** Station digits: rounded and heavy, like those on a controller. */
export const DIGITS = Platform.select({ ios: 'ui-rounded', default: 'sans-serif-black' });

export const useLargeType = (): boolean => useWindowDimensions().fontScale > 1.35;
export const mirrored = (): boolean => I18nManager.isRTL;

/** True when the owner asked the phone for less motion. */
export function useStill(): boolean {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let here = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (on) => {
        if (here) setStill(on);
      },
      () => undefined,
    );
    const change = AccessibilityInfo.addEventListener('reduceMotionChanged', setStill);
    return () => {
      here = false;
      change.remove();
    };
  }, []);
  return still;
}
