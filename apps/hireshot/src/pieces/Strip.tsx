import { Pressable, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { stageOf, type Hire, type Side } from '../core/hire.ts';
import { progress, sayProgress } from '../core/pairs.ts';
import { dayOf, dueOf, sayDay, sayDue } from '../core/time.ts';
import { Gap, Picture } from './Frames.tsx';
import { GUTTER, useEdges, useTint } from './look.ts';
import { Say } from './Say.tsx';
import type { Tint } from './tint.ts';

export type State = { readonly icon: IconName; readonly words: string; readonly tone: keyof Tint };
/** Where a hire stands, always as a symbol with words. */
export function stateOf(hire: Hire, now: number): State {
  const stage = stageOf(hire);
  if (stage === 'collecting')
    return { icon: 'camera', words: 'Walk-round not finished', tone: 'out' };
  if (stage === 'deposit') return { icon: 'money', words: 'Deposit open', tone: 'back' };
  if (stage === 'closed') {
    const day = hire.settled?.at ?? hire.backAt ?? now;
    return { icon: 'done', words: `Closed ${sayDay(dayOf(day), dayOf(now))}`, tone: 'good' };
  }
  const due = dueOf(hire.dueAt, now);
  if (due?.over) return { icon: 'overdue', words: sayDue(due), tone: 'alert' };
  return {
    icon: due === null ? 'outbound' : 'clock',
    words: due === null ? 'Out' : sayDue(due),
    tone: 'ink',
  };
}
export function StateLine({ hire, now }: { hire: Hire; now: number }) {
  const tint = useTint();
  const { icon, words, tone } = stateOf(hire, now);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
      <Icon name={icon} size={16} color={tint[tone]} weight="semibold" />
      <Say kind="strong" tone={tone} style={{ flexShrink: 1 }}>
        {words}
      </Say>
    </View>
  );
}

const CELL = 78;
/** A hire as its own pictures: what went out above, what has come back below, as on a contact sheet. */
export function HireStrip({ hire, now }: { hire: Hire; now: number }) {
  const tint = useTint();
  const edges = useEdges();
  const { width } = useWindowDimensions();
  const columns = Math.max(3, Math.floor(width / CELL));
  const cell = (width - GUTTER * (columns - 1)) / columns;
  const shown = hire.views.slice(0, columns);
  const more = hire.views.length - shown.length;
  const { matched, skipped, changed } = progress(hire);
  const row = (side: Side) => (
    <View
      style={{ flexDirection: 'row', gap: GUTTER, borderBottomWidth: 3, borderColor: tint[side] }}
    >
      {shown.map((view, i) => (
        <View key={view.id} style={{ width: cell, backgroundColor: tint.sheet }}>
          {view[side] === null ? (
            <Gap height={cell} />
          ) : (
            <Picture shot={view[side]} height={cell} crop />
          )}
          {more > 0 && i === columns - 1 ? (
            <View
              style={{
                position: 'absolute',
                end: 0,
                bottom: 0,
                paddingHorizontal: 6,
                backgroundColor: tint.fill,
              }}
            >
              <Say kind="small" tone="onfill">{`${more} more`}</Say>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
  const words = `${hire.thing}, ${hire.firm}. ${stateOf(hire, now).words}. ${sayProgress(hire)}${changed > 0 ? `, ${changed} changed` : ''}.`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={words}
      onPress={() => router.push({ pathname: '/hire', params: { id: hire.id } })}
      style={({ pressed }) => ({ gap: 8, paddingBottom: 28, opacity: pressed ? 0.7 : 1 })}
    >
      <View style={{ ...edges, gap: 2 }}>
        <Say kind="name">{hire.thing}</Say>
        <Say kind="small" tone="dim">
          {hire.firm}
        </Say>
      </View>
      <View style={{ gap: GUTTER }}>
        {row('out')}
        {matched + skipped > 0 ? row('back') : null}
      </View>
      <View style={{ ...edges, flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 2 }}>
        <StateLine hire={hire} now={now} />
        <Say count tone="dim">
          {sayProgress(hire)}
        </Say>
        {changed > 0 ? <Say tone="dim">{`${changed} changed`}</Say> : null}
      </View>
    </Pressable>
  );
}
