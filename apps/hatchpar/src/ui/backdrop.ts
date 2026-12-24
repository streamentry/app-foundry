import { Appearance, Platform } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { dark, light } from './palette.ts';

const ground = (): string => (Appearance.getColorScheme() === 'dark' ? dark : light).ground;

/**
 * What shows behind the app. On a small iPhone a sheet pushes the screen back and turns the clock white, so it must be
 * dark then. The color is remembered for the next launch, so it goes back to the app's own as soon as the sheet closes.
 */
export function setBackdrop(sheetOpen: boolean): void {
  SystemUI.setBackgroundColorAsync(Platform.OS === 'ios' && sheetOpen ? '#000000' : ground()).catch(() => undefined);
}

/** Keeps the backdrop dark while a system sheet, such as the file picker, is open. */
export async function behindSheet<T>(work: () => Promise<T>): Promise<T> {
  setBackdrop(true);
  try { return await work(); } finally { setBackdrop(false); }
}
