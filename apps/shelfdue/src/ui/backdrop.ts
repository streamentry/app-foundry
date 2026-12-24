import { Appearance } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { dark, light } from './palette.ts';

/** What shows behind the app during transitions and behind system sheets: the steel of the shelf. */
export function setBackdrop(): void {
  const steel = (Appearance.getColorScheme() === 'dark' ? dark : light).steel;
  SystemUI.setBackgroundColorAsync(steel).catch(() => undefined);
}
