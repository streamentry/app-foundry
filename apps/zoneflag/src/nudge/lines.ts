import type { NudgeKind } from '../settings.ts';

/** Title and body. Written by hand; the same words stand in DESIGN.md. `{Thing}` is `{thing}` with a capital. */
export type Line = readonly [title: string, body: string];
export type Values = Readonly<Record<string, string>>;

export const LINES: Readonly<Record<NudgeKind, readonly Line[]>> = {
  trouble: [
    ['{Thing} is still {trouble}', 'Marked {ago}. {Place}, where you left the flag.'],
    ['A loose end: {place}', '{Thing}, {trouble}. Worth taking the trowel along.'],
    ['It has not fixed itself', '{Thing}, {trouble}, marked {ago}.'],
    ['{Ago}: {trouble}', '{Thing}, {place}. Fix it or take the mark off.'],
    ['Bring the flat screwdriver', '{Thing} is still {trouble}. {Place}.'],
    ['The lawn forgets, the map does not', '{Thing}, {trouble}, {place}.'],
    ['Before the next mowing', '{Thing} is down as {trouble}. {Place}.'],
  ],
  season: [
    ['Today is the day you wrote down', '{Task}. {Left} on the list.'],
    ['{Task}, says your own handwriting', 'You picked this date. The list is where you left it.'],
    ['Controller door open?', '{Task} is on for today, by your own calendar.'],
    ['{Task} today', '{Left} to tick off, in the order you walk them.'],
    ['You asked for this one', '{Task}, on the date you chose.'],
    ['Boots first, then the list', '{Task} is down for today. {Left} on it.'],
  ],
  unwalked: [
    [
      'Station {no} is a rumor',
      'It has a key on the map and no walk yet. One run of water settles it.',
    ],
    ['What does station {no} water?', 'Nobody has walked it yet. Turn it on and look.'],
    ['One number without a place', 'Station {no}. A walk takes about as long as the station runs.'],
    ['{Count} still dark', 'Station {no} would be next, if you are out there anyway.'],
    ['Somebody wired station {no}', 'The map does not know to what. Turn it on once and find out.'],
    ['Station {no}, sight unseen', 'Next time it runs, take the phone along.'],
  ],
  bare: [
    ['{View}: no flags', 'Nice picture. Nothing sprinkles in it yet.'],
    ['Nothing stands in this one: {view}', 'Is it really dry there, or just not walked?'],
    ['Still only a photo', '{View}. Pick a station that waters it and walk.'],
    ['A picture without a flag', '{View}. Even the shut-off would be a start.'],
    ['Heads hide well', '{View}: not one is marked so far. Water brings them up.'],
    ['Taken {ago}, still empty', '{View}. The picture is there. The flags are not.'],
  ],
};

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

export function fill([title, body]: Line, values: Values): { title: string; body: string } {
  const put = (text: string): string =>
    text.replace(/\{(\w+)\}/g, (_, key: string) => {
      const value = values[key];
      return value ?? capital(values[key.charAt(0).toLowerCase() + key.slice(1)] ?? '');
    });
  return { title: put(title), body: put(body) };
}
