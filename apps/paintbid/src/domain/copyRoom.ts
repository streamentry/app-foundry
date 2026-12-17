/** Copies a room within a quote: the next free name and fresh ids. Pure, so it is tested in Node. */
import { MAX_NAME, MAX_ROOMS, type Room } from './types.ts';
import { makeRoom } from './validate.ts';

/** A trailing " <digits>" such as the 12 in "Bath 12". */
const NUMBER_SUFFIX = /^(.*\S) \d+$/;

/** Next free copy name: "Bedroom" -> "Bedroom 2", "Bedroom 2" -> "Bedroom 3"; skips names already used (case-insensitive, trimmed). */
export function nextRoomName(name: string, taken: readonly string[]): string {
  const trimmed = name.trim();
  const stripped = NUMBER_SUFFIX.exec(trimmed)?.[1]?.trim() ?? '';
  const base = stripped || trimmed;
  const used = new Set(taken.map((t) => t.trim().toLowerCase()));
  for (let n = 2; ; n += 1) {
    const suffix = ` ${n}`;
    const candidate = `${base.slice(0, MAX_NAME - suffix.length).trimEnd()}${suffix}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
}

/** A copy of the room with new ids, the next free name and the same measurements, surfaces, counts, trim and labor. */
export function copyRoom(room: Room, id: string, taken: readonly string[], roomCount: number): Room {
  if (roomCount >= MAX_ROOMS) throw new RangeError(`A quote holds at most ${MAX_ROOMS} rooms`);
  return makeRoom({
    ...room,
    id,
    name: nextRoomName(room.name, taken),
    openings: room.openings.map((o, i) => ({ ...o, id: `${id}-o${i + 1}` })),
  });
}
