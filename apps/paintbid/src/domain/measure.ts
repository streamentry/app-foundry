/**
 * Room geometry in integer hundredths. Lengths are hundredths of a unit, areas hundredths of a square unit.
 * Each area is rounded half-up exactly once, from exact integer products.
 */
import { mulDivRoundHalfUp } from './money.ts';
import type { Room } from './types.ts';

export interface RoomFigures {
  /** 2 x (L + W). Hundredths of a unit. */
  readonly perimeterH: number;
  /** round(2 x (L + W) x H / 100), before openings. */
  readonly grossWallsH: number;
  /** Sum of count x area for every opening. */
  readonly openingsH: number;
  /** Gross walls minus openings, never below zero. */
  readonly netWallsH: number;
  /** round(L x W / 100). */
  readonly ceilingH: number;
  /** The typed trim length, or the perimeter. */
  readonly trimLengthH: number;
  /** Walls (if on) plus ceiling (if on): the figure each room card leads with. */
  readonly paintableH: number;
  /** Each paintable surface times its coats: what the paint must cover. */
  readonly coatAreaH: number;
}

export function roomFigures(room: Room): RoomFigures {
  const perimeterH = 2 * (room.lengthH + room.widthH);
  const grossWallsH = mulDivRoundHalfUp(perimeterH, room.heightH, 100);
  const openingsH = room.openings.reduce((sum, o) => sum + o.count * o.areaHundredths, 0);
  const netWallsH = Math.max(0, grossWallsH - openingsH);
  const ceilingH = mulDivRoundHalfUp(room.lengthH, room.widthH, 100);
  const { walls, ceiling } = room.surfaces;
  return {
    perimeterH, grossWallsH, openingsH, netWallsH, ceilingH,
    trimLengthH: room.trimLengthH ?? perimeterH,
    paintableH: (walls.on ? netWallsH : 0) + (ceiling.on ? ceilingH : 0),
    coatAreaH: (walls.on ? netWallsH * walls.coats : 0) + (ceiling.on ? ceilingH * ceiling.coats : 0),
  };
}
