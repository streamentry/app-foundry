import { Appearance } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { dark, light } from './palette.ts';

/** What shows behind the app during transitions and behind system sheets: the app's own paper. */
export function setBackdrop(): void {
  const paper = (Appearance.getColorScheme() === 'dark' ? dark : light).paper;
  SystemUI.setBackgroundColorAsync(paper).catch(() => undefined);
}
