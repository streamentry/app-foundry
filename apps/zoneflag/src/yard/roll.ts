import { flagLine, partLine } from './say.ts';
import type { Head, Part, Station, Yard } from './types.ts';

/** The yard as a list: each station with its heads, then the buried parts. `hurt` keeps only what has an open problem. */
export type RollLine =
  | {
      readonly is: 'station';
      readonly id: string;
      readonly station: Station;
      readonly heads: number;
    }
  | { readonly is: 'head'; readonly id: string; readonly head: Head; readonly say: string }
  | { readonly is: 'title'; readonly id: string; readonly words: string }
  | { readonly is: 'part'; readonly id: string; readonly part: Part; readonly say: string };

export function rollCall(y: Yard, hurt: boolean): readonly RollLine[] {
  const counts = (one: Head | Part): boolean => !hurt || one.trouble !== null;
  const stations = y.stations.flatMap((station): RollLine[] => {
    const heads = y.heads.filter((h) => h.station === station.id && counts(h));
    if (hurt && heads.length === 0) return [];
    return [
      { is: 'station', id: station.id, station, heads: heads.length },
      ...heads.map((head): RollLine => ({ is: 'head', id: head.id, head, say: flagLine(y, head) })),
    ];
  });
  const parts = y.parts.filter(counts);
  return parts.length === 0
    ? stations
    : [
        ...stations,
        { is: 'title', id: 'parts', words: 'Buried parts' },
        ...parts.map((part): RollLine => ({
          is: 'part',
          id: part.id,
          part,
          say: partLine(y, part),
        })),
      ];
}
