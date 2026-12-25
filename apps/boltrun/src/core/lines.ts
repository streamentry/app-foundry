import type { Kind } from './nudge.ts';

/**
 * Written by hand in one voice: the older colleague at the next bench (DESIGN.md, "Voice"). `{job}` is the name of the
 * job, `{length}` what its layout says to order, or what was ordered, `{days}` days since it was quoted or ordered,
 * `{sizes}` "1 typical size" or "4 typical sizes". Only what the worksheet knows may be claimed.
 */
export type Line = { readonly title: string; readonly body: string };
export const LINES: Readonly<Record<Kind, readonly Line[]>> = {
  order: [
    {
      title: '{job}: yes, no, or silence?',
      body: 'The quote has been out for {days} days. It stood at {length}.',
    },
    {
      title: 'A quote with no fabric',
      body: '{job}, {length}, quoted {days} days ago. Order it or let it go. The roll does not mind.',
    },
    {
      title: '{length} for {job}',
      body: 'Quoted, not ordered. If the answer was yes, the supplier is the next call.',
    },
    {
      title: 'Somebody is still thinking about {job}',
      body: 'Could be the customer, could be you. {length}, going by your layout.',
    },
    {
      title: 'Ordered it already?',
      body: 'Then tell the worksheet. {job} still says quoted, at {length}.',
    },
    {
      title: 'One for the phone list',
      body: '{job}. Quoted {days} days ago, and a short call would settle it.',
    },
    {
      title: 'The sofa will not ask, so we do',
      body: 'Whatever {job} is, its {length} is not marked as ordered.',
    },
  ],
  cut: [
    { title: 'Has {job} met the shears?', body: 'Its {length} was ordered {days} days ago.' },
    {
      title: 'Chalk is next',
      body: 'The layout for {job} is drawn, and the cloth was ordered {days} days ago.',
    },
    {
      title: 'If the roll has come',
      body: '{job} wants {length} and a clear table. The cutting order is ready.',
    },
    {
      title: 'Measure the roll before {job}',
      body: 'You ordered {length}. A minute with the tape is cheaper than a short back panel.',
    },
    {
      title: 'Still folded?',
      body: 'Unroll the cloth for {job} and see where its first repeat starts. The layout assumes the cut end.',
    },
    {
      title: '{job}, cut or not?',
      body: 'The worksheet says not yet. Mark it cut and it will stop asking.',
    },
  ],
  measure: [
    {
      title: '{job} is still furniture in general',
      body: '{sizes} came off a list. The real one will disagree.',
    },
    { title: 'Tape first, price second', body: '{job} still has {sizes} in it.' },
    {
      title: 'No two frames agree',
      body: 'Before {job} gets a price, hold the tape against {sizes}.',
    },
    { title: 'A number to doubt', body: '{length} for {job} rests on {sizes}.' },
    {
      title: 'Next time you stand beside {job}',
      body: 'Bring the tape. {sizes} to check, and then the layout is about your piece and not anybody’s.',
    },
    {
      title: '{job}: guessed or measured?',
      body: 'A bit of both so far. {sizes} to go.',
    },
  ],
};
