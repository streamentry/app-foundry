export const NUDGE_KINDS = ['after', 'lengths', 'over'] as const;
export type NudgeKind = (typeof NUDGE_KINDS)[number];
export type Line = { readonly title: string; readonly body: string };

/**
 * Written by hand, one voice: the stage manager of DESIGN.md. Each line has to be true for every figure that can stand in
 * it, and none may name a student.
 *
 * {recital} its name · {when} "tomorrow", "in 9 days" · {acts} "1 act", "4 acts" · {guess} "3:00" · {over} "8 min" · {ended} "ended 6 min
 * later than planned", "ended on time"
 */
export const LINES: Readonly<Record<NudgeKind, readonly Line[]>> = {
  lengths: [
    {
      title: '{recital} is {when}',
      body: '{acts} still without a length. Until then the end time is a guess with good manners.',
    },
    {
      title: 'How long is it, really?',
      body: '{recital}, {when}: {acts} to time. Ask for a run-through and hold the phone.',
    },
    {
      title: 'The hall will want to know',
      body: 'When does {recital} end? With {acts} untimed, nobody can say. It is {when}.',
    },
    {
      title: 'A job for this week’s lessons',
      body: 'Time one piece per lesson. {recital} is {when} and has {acts} left to measure.',
    },
    {
      title: '{acts}, no length',
      body: '{recital} is {when}. The app counts {guess} for each. Slow movements may disagree.',
    },
    {
      title: 'Before you print anything',
      body: '{recital} is {when}, with {acts} still counted at a guess.',
    },
    {
      title: 'Stopwatch, please',
      body: '{acts} to go for {recital}. It is {when}, and first pages always run long.',
    },
  ],
  over: [
    {
      title: '{recital} runs {over} over',
      body: 'It is {when}. A different order may win some of it back, and nobody has to play faster.',
    },
    {
      title: 'The caretaker has keys and a watch',
      body: '{recital} ends {over} past your target. It is {when}, so there is time to argue with it.',
    },
    {
      title: '{over} too long',
      body: 'That is {recital}, {when}. Look between the acts first. That is where minutes hide.',
    },
    {
      title: 'Something has to give {over}',
      body: '{recital} is {when}. Start with the stage changes. Nobody will miss them.',
    },
    {
      title: 'On paper it does not fit yet',
      body: '{recital}, {when}: {over} past the end you wanted.',
    },
    {
      title: 'A quiet word about the end time',
      body: '{recital} is {when} and {over} over. Halls rarely stretch.',
    },
  ],
  after: [
    {
      title: 'The hall is quiet again',
      body: '{recital} {ended}. The report shows where the minutes went.',
    },
    {
      title: 'For the record',
      body: '{recital} {ended}. Every act is written down, planned and actual.',
    },
    {
      title: 'Chairs stacked, piano shut',
      body: '{recital} {ended}. Two minutes with the report now, while you still remember why.',
    },
    {
      title: 'What the clock saw',
      body: '{recital} {ended}. The gaps between the acts are worth a look.',
    },
    {
      title: 'Before you forget how it went',
      body: '{recital} {ended}. The real lengths are there for whoever plays that piece next year.',
    },
    {
      title: 'Next time you will know',
      body: '{recital} {ended}. The report says which acts took their time.',
    },
  ],
};
