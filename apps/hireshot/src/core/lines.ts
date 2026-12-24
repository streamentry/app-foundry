import type { NudgeKind } from './settings.ts';

export type Line = { readonly title: string; readonly body: string };
/** Written by hand for this app. DESIGN.md has the same lines, and a test compares the two. */
export const LINES: Readonly<Record<NudgeKind, readonly Line[]>> = {
  due: [
    {
      title: '{thing} goes back tomorrow',
      body: '{views} to match. The pick-up pictures are ready to line up.',
    },
    {
      title: 'Tomorrow, same angles',
      body: '{thing}, {views}, the same way as on {date}.',
    },
    {
      title: 'One more lap tomorrow',
      body: '{thing} is due at {firm}. {views} to match, then the keys.',
    },
    {
      title: 'Before the tailgate goes up',
      body: '{thing} leaves tomorrow with {views} still unmatched.',
    },
    {
      title: 'Fuel, mud, pictures',
      body: '{thing} is due tomorrow. Here it is {views}, the rest is up to you.',
    },
    {
      title: 'Leave ten minutes early',
      body: '{thing} back to {firm} tomorrow, {views} to line up first.',
    },
    {
      title: '{firm}, tomorrow',
      body: '{thing} wants to be seen from {views} once more.',
    },
  ],
  deposit: [
    {
      title: '{firm} and your {sum}',
      body: '{thing} went back on {date}. No refund marked yet.',
    },
    {
      title: 'Did {sum} land?',
      body: 'Deposit for {thing}, returned {date}. Mark it and this goes quiet.',
    },
    {
      title: '{days} of quiet about {sum}',
      body: '{thing} is back at {firm}. Your account knows more than I do.',
    },
    {
      title: 'A deposit is a loan you made',
      body: '{sum} to {firm}, {days} since {thing} went back.',
    },
    {
      title: '{thing} went back. Did {sum}?',
      body: 'Handed over on {date}, deposit still open here.',
    },
    {
      title: 'One line to look for',
      body: '{firm}, {sum}, some day after {date}.',
    },
    {
      title: 'The pictures are in order',
      body: 'The {sum} for {thing} is not, as far as this phone knows.',
    },
  ],
  clear: [
    {
      title: '{size} of {thing}',
      body: 'Closed on {date}. The pictures can go and the record can stay.',
    },
    {
      title: 'Still looking at {thing}?',
      body: '{pictures} from a hire that closed on {date}. {size}.',
    },
    {
      title: 'Room for the next one',
      body: '{thing} has been closed since {date} and still takes {size}.',
    },
    {
      title: 'Old dents, {size}',
      body: '{thing}, closed {date}. Keep the pictures or let them go.',
    },
    {
      title: '{pictures} nobody asked for',
      body: '{thing} went back to {firm} long ago. Clearing them frees {size}.',
    },
    {
      title: 'A quiet {size}',
      body: '{thing}, closed since {date}. Its page can clear the pictures and keep the dates.',
    },
  ],
};
