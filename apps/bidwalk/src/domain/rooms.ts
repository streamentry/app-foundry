/** Immutable edits to a bid's rooms and lines. Each returns a new bid; the caller validates and saves it. */
import type { Bid, Line, Room, RoomKind, Selection } from './types.ts';

export const ROOM_STARTERS: readonly RoomKind[] = ['kitchen', 'bath', 'bedroom', 'living', 'exterior', 'basement', 'other'];

export function addRoom(bid: Bid, room: Room): Bid {
  return { ...bid, rooms: [...bid.rooms, room] };
}

export function replaceRoom(bid: Bid, room: Room): Bid {
  if (!bid.rooms.some((r) => r.id === room.id)) throw new RangeError('That room no longer exists');
  return { ...bid, rooms: bid.rooms.map((r) => (r.id === room.id ? room : r)) };
}

export function removeRoom(bid: Bid, roomId: string): Bid {
  return { ...bid, rooms: bid.rooms.filter((r) => r.id !== roomId) };
}

/** Moves a room one place earlier (-1) or later (1) in walk order. At either end it stays put. */
export function moveRoom(bid: Bid, roomId: string, delta: -1 | 1): Bid {
  const from = bid.rooms.findIndex((r) => r.id === roomId);
  if (from < 0) throw new RangeError('That room no longer exists');
  const to = from + delta;
  if (to < 0 || to >= bid.rooms.length) return bid;
  const rooms = [...bid.rooms];
  const [moved] = rooms.splice(from, 1);
  if (!moved) return bid;
  rooms.splice(to, 0, moved);
  return { ...bid, rooms };
}

function mapRoom(bid: Bid, roomId: string, fn: (room: Room) => Room): Bid {
  if (!bid.rooms.some((r) => r.id === roomId)) throw new RangeError('That room no longer exists');
  return { ...bid, rooms: bid.rooms.map((r) => (r.id === roomId ? fn(r) : r)) };
}

/** True when saving `line` would erase a client selection already recorded on the stored line with the same id. */
export function wouldDropSelection(bid: Bid, roomId: string, line: Line): boolean {
  const stored = bid.rooms.find((r) => r.id === roomId)?.lines.find((l) => l.id === line.id);
  return Boolean(stored?.selection) && line.allowanceMinor === null;
}

/**
 * Adds the line, or replaces the line with the same id. A line that stops being an allowance loses its selection,
 * but only when the caller passes `dropSelection: true`; otherwise the edit is refused so a selection is never lost silently.
 */
export function upsertLine(bid: Bid, roomId: string, line: Line, opts: { readonly dropSelection?: boolean } = {}): Bid {
  if (wouldDropSelection(bid, roomId, line) && opts.dropSelection !== true) {
    throw new RangeError('This line has a recorded selection. Confirm before turning off the allowance.');
  }
  const next: Line = line.allowanceMinor === null ? { ...line, selection: null } : line;
  return mapRoom(bid, roomId, (room) => (room.lines.some((l) => l.id === next.id)
    ? { ...room, lines: room.lines.map((l) => (l.id === next.id ? next : l)) }
    : { ...room, lines: [...room.lines, next] }));
}

export function removeLine(bid: Bid, roomId: string, lineId: string): Bid {
  return mapRoom(bid, roomId, (room) => ({ ...room, lines: room.lines.filter((l) => l.id !== lineId) }));
}

/** Records (or clears, with null) the client's selection on an allowance line. */
export function setSelection(bid: Bid, roomId: string, lineId: string, selection: Selection | null): Bid {
  return mapRoom(bid, roomId, (room) => ({
    ...room,
    lines: room.lines.map((l) => {
      if (l.id !== lineId) return l;
      if (l.allowanceMinor === null) throw new RangeError('Only an allowance line can have a selection');
      return { ...l, selection };
    }),
  }));
}

export function findRoom(bid: Bid, roomId: string): Room | null {
  return bid.rooms.find((r) => r.id === roomId) ?? null;
}

export function findLine(room: Room, lineId: string): Line | null {
  return room.lines.find((l) => l.id === lineId) ?? null;
}
