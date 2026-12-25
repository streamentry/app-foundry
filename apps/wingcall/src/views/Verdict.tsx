import { View } from 'react-native';
import { clock, roughly } from '../domain/clock.ts';
import { verdict, type Timeline } from '../domain/timeline.ts';
import type { Recital } from '../domain/types.ts';
import { endsLead, verdictWords } from '../strings.ts';
import { useH24 } from '../ui/look.ts';
import { Flag } from '../ui/controls.tsx';
import { TONE } from '../ui/marks.ts';
import { Say } from '../ui/Say.tsx';

/** When it ends, first and largest, and what that means for the hall. */
export function Verdict({ recital, timeline }: { recital: Recital; timeline: Timeline }) {
  const h24 = useH24();
  const v = verdict(recital, timeline);
  const { ends, note, tone } = verdictWords(v, timeline.guesses, h24);
  const parts = `${roughly(timeline.seconds)} in all, ${roughly(timeline.changing)} of it stage changes`;
  return (
    <View
      accessible
      accessibilityLabel={[ends, note, parts].filter(Boolean).join('. ')}
      style={{ gap: 2 }}
    >
      <Say as="small" shade="pencil">
        {endsLead(timeline.guesses)}
      </Say>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14 }}>
        <Say as="end">{clock(v.end, h24)}</Say>
        {note ? <Flag icon={TONE[tone].icon} shade={TONE[tone].shade} words={note} /> : null}
      </View>
      <Say as="small" shade="pencil">
        {parts}
      </Say>
    </View>
  );
}
