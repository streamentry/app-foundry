import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, useColorScheme } from 'react-native';
import { day, night, type Palette } from './palette.ts';

export const useColors = (): Palette => (useColorScheme() === 'dark' ? night : day);

/** The system's fixed-width face, for everything that identifies a thing. */
export const MONO = Platform.select({ ios: 'ui-monospace', default: 'monospace' });
export const SIDE = 16;
export const TALL = 52;
export const CORNER = 10;

/** True while the user wants less motion. */
export function useCalm(): boolean {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (mounted) setCalm(v);
    });
    const watch = AccessibilityInfo.addEventListener('reduceMotionChanged', setCalm);
    return () => {
      mounted = false;
      watch.remove();
    };
  }, []);
  return calm;
}
