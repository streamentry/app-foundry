export type Size = { readonly width: number; readonly height: number };

/** A stored picture is never longer than this. Enough to read a serial plate, small enough to keep a season. */
export const LONG_EDGE = 1600;
export const REPORT_EDGE = 900;

/** The size to scale to, or null when the picture is small enough already. */
export function fitLong(width: number, height: number, edge: number = LONG_EDGE): Size | null {
  const scale = edge / Math.max(width, height);
  if (scale >= 1) return null;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export const sideways = ({ width, height }: Size): boolean => width > height;

/** The largest 3:4 frame that fits, or 4:3 when the room is wider than high. The camera crops its picture to it. */
export function frameIn(width: number, height: number): Size {
  const ratio = width > height ? 4 / 3 : 3 / 4;
  const wide = Math.min(width, height * ratio);
  return { width: Math.floor(wide), height: Math.floor(wide / ratio) };
}

/**
 * How the first picture lies over the finder. `turn` 0 is as it was taken. With the phone's rotation locked, a picture
 * taken sideways is wide while the finder stays upright; a quarter turn, to either side, makes it fill the frame.
 */
export type Turn = 0 | 1 | 2;
export function ghostBox(frame: Size, turn: Turn): Size & { readonly degrees: number } {
  if (turn === 0) return { ...frame, degrees: 0 };
  return { width: frame.height, height: frame.width, degrees: turn === 1 ? 90 : -90 };
}

const MB = 1_000_000;
export function sayBytes(bytes: number): string {
  if (bytes <= 0) return '0 MB';
  const mb = bytes / MB;
  if (mb >= 1000) return `${(mb / 1000).toFixed(1)} GB`;
  return mb >= 10 ? `${Math.round(mb)} MB` : `${Math.max(0.1, mb).toFixed(1)} MB`;
}
