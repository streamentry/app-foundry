import type { NudgeKind } from './nudges.ts';

/**
 * Written by hand, in the voice of the one at the next block (DESIGN.md). {item} the piece, {left} weight still on the
 * block, {weeks} weeks since the last test, {cut} the cut, {price} its shelf price, {needs} its break-even price.
 */
export const LINES: Readonly<
  Record<NudgeKind, readonly { readonly title: string; readonly body: string }[]>
> = {
  open: [
    { title: 'The ticket does not balance yet', body: '{item}: {left} still on the block.' },
    {
      title: 'Did it walk?',
      body: '{left} of {item} never made it to the scale. Not on paper, anyway.',
    },
    {
      title: '{item}: one number short',
      body: 'It came in, it got cut, and {left} of it was never written down.',
    },
    {
      title: 'Half a test is a guess',
      body: '{item} has {left} to go. Weigh that and it is a number.',
    },
    {
      title: 'Somebody left a ticket on the block',
      body: '{item}, {left} open. Weigh it, or close it and call it loss.',
    },
    { title: '{left}, whereabouts unknown', body: 'Last seen as part of {item}.' },
    {
      title: 'The knife is dry by now',
      body: '{item} still has {left} without a line of its own.',
    },
  ],
  stale: [
    { title: 'Same price, older numbers', body: '{item} was last tested {weeks} weeks ago.' },
    {
      title: '{weeks} weeks since {item} saw the scale',
      body: 'Suppliers change how they trim. They rarely ring to say so.',
    },
    {
      title: 'Next {item} that comes in',
      body: 'Weigh it before and after. The last numbers are {weeks} weeks old.',
    },
    { title: 'An old yield is a nice story', body: '{item}, as told {weeks} weeks ago.' },
    {
      title: 'What does {item} cost you now?',
      body: 'The book only knows what it cost {weeks} weeks ago.',
    },
    {
      title: 'Dust on the {item} page',
      body: '{weeks} weeks of it. One delivery on the scale clears that.',
    },
    {
      title: 'Still cutting {item} the same way?',
      body: 'Last tested {weeks} weeks ago. Might be better now. Might not.',
    },
  ],
  under: [
    {
      title: '{cut} is selling under its own cost',
      body: '{price} on the board, {needs} on the ticket. That is from {item}.',
    },
    {
      title: 'Good news for whoever buys {cut}',
      body: 'They pay {price} for what costs you {needs}.',
    },
    {
      title: 'Check the chalk on {cut}',
      body: 'It says {price}. The last {item} test says {needs}, just to come out even.',
    },
    {
      title: 'The more {cut} you sell',
      body: 'the less is left. It costs {needs} and goes for {price}. See {item}.',
    },
    {
      title: '{cut} at {price}',
      body: 'Break-even is {needs}. Somebody is getting a good deal, and it is not you.',
    },
    {
      title: 'One price on the board is off',
      body: '{cut}, from {item}: {price} where {needs} would only cover it.',
    },
    { title: '{needs} in, {price} out', body: 'That is {cut}, going by the last {item} test.' },
  ],
};
