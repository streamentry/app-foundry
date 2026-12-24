import type { NudgeKind } from './nudges.ts';

export type Line = { readonly title: string; readonly body: string };

/**
 * Handwritten, one voice: see "Voice" in DESIGN.md. `{ask}` is what to buy ("2 skeins of lot 5120"), `{amount}` an
 * amount ("3.5 skeins", "0.4 of a skein"), `{lot}` a lot ("lot 4471", "an unlabeled lot"). Each line has to be true of
 * cotton and wool, hook and needles, and may claim nothing the stash does not show.
 */
export const LINES: Readonly<Record<NudgeKind, readonly Line[]>> = {
  short: [
    {
      title: '{project}, still short',
      body: '{yarn}: {ask}. Worth a look next time you pass the shop.',
    },
    {
      title: 'Did {project} ever get its yarn?',
      body: 'The shelf says not yet. {yarn}, {ask}.',
    },
    { title: 'For the back of a receipt', body: '{yarn}, {ask}. For {project}.' },
    { title: '{yarn} is the hold-up', body: '{project} is waiting for {ask}.' },
    {
      title: 'If a yarn shop happens to you this week',
      body: 'You went in for {yarn}: {ask}. Everything else is your own doing.',
    },
    { title: 'What was it {project} needed?', body: '{ask}. {yarn}. Now you can stop wondering.' },
  ],
  held: [
    {
      title: 'Still for {project}?',
      body: '{amount} of {yarn} put by, and a month or more without a stitch.',
    },
    {
      title: '{project} is paused, says the shelf',
      body: 'If it is finished, mark it and the shelf will add up again. It holds {amount} of {yarn}.',
    },
    {
      title: 'A good evening for {project}',
      body: 'The yarn is already put by: {amount} of {yarn}. The hard part is finding the pattern.',
    },
    {
      title: '{amount}, spoken for',
      body: '{yarn}, held for {project}. Let go of it and other plans can have it.',
    },
    {
      title: 'Plans change',
      body: '{project} was one a month ago, with {amount} of {yarn}. Keep it or drop it, both are allowed.',
    },
    {
      title: 'Where did you leave {project}?',
      body: 'Its {yarn} is where the app last saw it: {amount}, on hold.',
    },
  ],
  oddment: [
    {
      title: '{amount} of {yarn}',
      body: 'Too little for a sleeve, too nice for the bin. A stripe somewhere?',
    },
    { title: 'The last of {lot}', body: '{yarn}, {amount}. Pompoms have started with less.' },
    {
      title: 'A small ball is looking for work',
      body: '{yarn}, {lot}. Cuffs, a pocket lining, one brave granny square.',
    },
    {
      title: 'Is there still some {yarn}?',
      body: 'The shelf says {amount} of {lot}. If it went into something, cross it off.',
    },
    {
      title: 'Before you buy a contrast color',
      body: 'You own one already: {yarn}, {amount}.',
    },
    {
      title: 'Next present, no ribbon needed',
      body: 'What is left of {yarn} ties a decent bow. {amount}, to be exact.',
    },
  ],
};
