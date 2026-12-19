/** Advisory checks on one room. They warn; they never block a save. */
import { roomFigures, type RoomFigures } from './measure.ts';
import type { Room, Surface, SurfaceSettings } from './types.ts';

export type RoomCheck = 'openingsCoverWalls' | 'nothingPriced';

const PRICED_SURFACES: readonly Surface[] = ['walls', 'ceiling', 'trim', 'doors', 'windows'];

/** Checks from live figures, so the room form can warn while the painter is still typing. */
export function surfaceChecks(surfaces: SurfaceSettings, figures: RoomFigures, laborMode: boolean): readonly RoomCheck[] {
  const checks: RoomCheck[] = [];
  if (surfaces.walls.on && figures.openingsH > 0 && figures.openingsH >= figures.grossWallsH) checks.push('openingsCoverWalls');
  if (!laborMode && PRICED_SURFACES.every((s) => !surfaces[s].on)) checks.push('nothingPriced');
  return checks;
}

export const roomChecks = (room: Room, laborMode: boolean): readonly RoomCheck[] => surfaceChecks(room.surfaces, roomFigures(room), laborMode);

export const ROOM_CHECK_TEXT: Readonly<Record<RoomCheck, string>> = {
  openingsCoverWalls: 'Openings cover all the wall area. Walls price at zero.',
  nothingPriced: 'No surfaces are on. This room prices at zero.',
};
