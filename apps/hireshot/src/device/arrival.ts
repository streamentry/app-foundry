import { clearTray } from './tray.ts';
import type { Picked } from './carry.ts';

type Box = Extract<Picked, { ok: true }>;
let waiting: Box | null = null;

/** The backup that was picked in Settings, on its way to the page that asks what to do with it. */
export const announce = (box: Box): void => {
  waiting = box;
};
export const arrival = (): Box | null => waiting;
export const dismiss = (): void => {
  waiting = null;
  clearTray();
};
