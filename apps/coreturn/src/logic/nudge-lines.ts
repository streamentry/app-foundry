import type { NudgeKind } from './prefs.ts';

export type NudgeLine = { readonly title: string; readonly body: string };
export type NudgeValues = {
  readonly part: string;
  readonly supplier: string;
  readonly sum: string;
  /** "today", "tomorrow", "in 3 days": how far the last day of the window is. */
  readonly left: string;
  readonly date: string;
  readonly since: string;
  readonly cores: string;
  readonly days: string;
};

/**
 * The old hand behind the parts counter: dry, exact, on the owner's side. Every line names something from the owner's
 * own tags. Rules and voice are in DESIGN.md; a person has to read these aloud before release (QA-checklist, CT-20).
 */
export const LINES: Readonly<Record<NudgeKind, readonly NudgeLine[]>> = {
  window: [
    {
      title: '{part}, {sum}',
      body: '{supplier} takes it back until {date}. After that it is scrap you paid for.',
    },
    {
      title: 'The old {part} is still here',
      body: 'Its window at {supplier} ends {left}. {sum} rides on it.',
    },
    { title: '{sum} with a date on it', body: 'One {part}, due at {supplier} by {date}.' },
    {
      title: 'Check under the bench',
      body: 'The {part} for {supplier} has a window that ends {left}.',
    },
    {
      title: 'Your tag says {date}',
      body: 'Old {part} back to {supplier}, {sum} back to you.',
    },
    { title: '{supplier}, {left}', body: 'Last day on the tag for the {part}. {sum}.' },
    {
      title: 'One old {part}, looking for a ride',
      body: '{supplier} wants it by {date}. You want the {sum}.',
    },
    {
      title: 'The new {part} works, then?',
      body: 'Good. The old one is worth {sum} at {supplier} until {date}.',
    },
  ],
  van: [
    {
      title: '{sum} is riding with you',
      body: '{cores} for {supplier}. In the van since {since}.',
    },
    { title: 'Going past {supplier}?', body: '{cores} in the van for them. {sum}.' },
    {
      title: 'The van is not a shelf',
      body: '{cores} for {supplier}, worth {sum}, and {days} on the road so far.',
    },
    { title: '{supplier} has your {sum}', body: 'You have {cores} of theirs. Fair swap.' },
    {
      title: 'What rattles back there?',
      body: 'Since {since}: {cores} for {supplier}. {sum}.',
    },
    { title: 'Same load as on {since}', body: '{cores}, still for {supplier}, still {sum}.' },
    {
      title: 'A lighter van, {sum} heavier wallet',
      body: '{cores}, one stop: {supplier}.',
    },
    { title: '{days} of free delivery', body: '{cores} for {supplier}. The fare is {sum}.' },
  ],
  credit: [
    {
      title: 'Did {supplier} pay up?',
      body: 'The {part} went back on {date}. No {sum} on the tag yet.',
    },
    {
      title: '{sum}, somewhere',
      body: '{supplier} has had the {part} for {days}. Look at the statement.',
    },
    {
      title: 'One line to look for',
      body: 'Core credit, {part}, {sum}. Handed over {date} at {supplier}.',
    },
    {
      title: 'Quiet over at {supplier}',
      body: '{part} returned {date}, credit not entered. It may be on the statement.',
    },
    {
      title: 'Part gone, money not here',
      body: '{part}, {supplier}, {days} ago. {sum} is still open.',
    },
    { title: 'Worth one phone call', body: '{supplier}, about the {part} from {date}. {sum}.' },
    {
      title: 'They have the {part}',
      body: 'You have a tag that says {sum}. {supplier}, handed over {date}.',
    },
    {
      title: 'A tag still hangs here',
      body: '{part}, back at {supplier} for {days}. Take it down once you see the {sum}.',
    },
  ],
};

/** "Brake caliper" becomes "brake caliper" inside a sentence; "A/C compressor" and "ABS module" stay. */
const inside = (part: string): string =>
  /^\p{Lu}(\p{Ll}|$)/u.test(part) ? part.charAt(0).toLocaleLowerCase() + part.slice(1) : part;
const LONG = 28;
const clip = (text: string): string =>
  text.length > LONG ? `${text.slice(0, LONG - 1).trimEnd()}…` : text;

export function sayLine(line: NudgeLine, values: NudgeValues): NudgeLine {
  const known: Readonly<Record<string, string>> = {
    ...values,
    part: clip(inside(values.part)),
    supplier: clip(values.supplier),
  };
  const fill = (text: string): string => {
    const said = text.replace(/\{(\w+)\}/g, (hole, key: string) => known[key] ?? hole);
    return said.charAt(0).toLocaleUpperCase() + said.slice(1);
  };
  return { title: fill(line.title), body: fill(line.body) };
}
