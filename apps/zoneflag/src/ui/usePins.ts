import { useMemo } from 'react';
import { flagLine, partLine, stationOf } from '../yard/say.ts';
import type { Yard } from '../yard/types.ts';
import type { Pin, Plate } from './YardPicture.tsx';

/** The marks of one view. `station` leaves only its flags standing; `walk` tells which of them were tapped or dropped. */
export function usePins(
  yard: Yard,
  view: string,
  station: string | null,
  walk?: { readonly tapped: ReadonlySet<string>; readonly dropped: ReadonlySet<string> },
): { readonly pins: readonly Pin[]; readonly plates: readonly Plate[] } {
  return useMemo(() => {
    const pins = yard.heads
      .filter((h) => h.at.view === view)
      .map((h): Pin => {
        const mine = h.station === station;
        const hollow = walk !== undefined && mine && !walk.tapped.has(h.id);
        const say = flagLine(yard, h);
        return {
          id: h.id,
          u: h.at.u,
          v: h.at.v,
          no: stationOf(yard, h.station)?.no ?? 0,
          say: walk === undefined ? say : `${say}, ${hollow ? 'not seen yet' : 'seen'}`,
          hurt: h.trouble !== null,
          faded: station !== null && !mine,
          hollow,
          fresh: walk?.dropped.has(h.id) ?? false,
        };
      });
    const plates = yard.parts.flatMap((p): Plate[] =>
      p.at?.view === view
        ? [
            {
              id: p.id,
              u: p.at.u,
              v: p.at.v,
              part: p.part,
              say: partLine(yard, p),
              hurt: p.trouble !== null,
              faded: walk !== undefined || (station !== null && !p.serves.includes(station)),
            },
          ]
        : [],
    );
    return { pins, plates };
  }, [yard, view, station, walk]);
}
