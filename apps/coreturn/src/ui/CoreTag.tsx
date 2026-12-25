import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { sayMoney } from '../logic/money.ts';
import type { Prefs } from '../logic/prefs.ts';
import type { Core } from '../logic/shop.ts';
import type { Day } from '../logic/day.ts';
import { sayTag, stubOf, type Mood } from '../logic/tag.ts';
import type { Paint } from './paint.ts';
import { usePaint, useTallText } from './style.ts';
import { Txt } from './Txt.tsx';

const MOODS: Readonly<Record<Mood, { tone: keyof Paint; icon: IconName }>> = {
  over: { tone: 'late', icon: 'warning' },
  soon: { tone: 'soon', icon: 'clock' },
  fine: { tone: 'ink', icon: 'calendar' },
  open: { tone: 'ink', icon: 'calendar' },
  good: { tone: 'good', icon: 'done' },
};
const EYELET = 26;

/**
 * One old part. A rounded end with an eyelet, a square end behind a tear line, and there the number that changes every
 * day. The tag opens the core; `action` is its next step and stands outside of that touch target.
 */
export function CoreTag({
  core,
  supplier,
  today,
  prefs,
  onPress,
  action,
  large = false,
}: {
  core: Core;
  supplier: string;
  today: Day;
  prefs: Prefs;
  onPress?: () => void;
  action?: ReactNode;
  /** On its own page. */
  large?: boolean;
}) {
  const paint = usePaint();
  const tall = useTallText();
  const receipt = core.receipt === '' ? null : `Receipt ${core.receipt}`;
  const spoken = sayTag(core, supplier, today, prefs);
  const row = { flexDirection: tall ? 'column' : 'row' } as const;
  const face = (
    <>
      <View style={{ flex: tall ? undefined : 1, flexDirection: 'row', gap: 12, padding: 14 }}>
        <View
          style={{
            width: 18,
            height: 18,
            marginTop: 5,
            borderRadius: 9,
            borderWidth: 4,
            borderColor: paint.dim,
            backgroundColor: paint.floor,
          }}
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt kind="part">{core.part}</Txt>
          <Txt>
            {supplier} · {sayMoney(core.charge, prefs.coin)}
          </Txt>
          {[receipt, core.job === '' ? null : core.job]
            .filter((text) => text !== null)
            .map((text) => (
              <Txt key={text} kind="small" tone="dim" numberOfLines={2}>
                {text}
              </Txt>
            ))}
        </View>
      </View>
      <Stubend core={core} today={today} prefs={prefs} large={large} />
    </>
  );
  return (
    <View
      style={{
        backgroundColor: paint.tag,
        borderStartStartRadius: EYELET,
        borderEndStartRadius: EYELET,
        borderStartEndRadius: 4,
        borderEndEndRadius: 4,
      }}
    >
      {onPress === undefined ? (
        <View accessible accessibilityLabel={spoken} style={row}>
          {face}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={spoken}
          onPress={onPress}
          style={({ pressed }) => [row, { opacity: pressed ? 0.65 : 1 }]}
        >
          {face}
        </Pressable>
      )}
      {action === undefined ? null : (
        <View style={{ flexDirection: 'row', paddingStart: 44, paddingEnd: 14, paddingBottom: 12 }}>
          {action}
        </View>
      )}
    </View>
  );
}

function Stubend({
  core,
  today,
  prefs,
  large,
}: {
  core: Core;
  today: Day;
  prefs: Prefs;
  large: boolean;
}) {
  const paint = usePaint();
  const tall = useTallText();
  const { figure, unit, mood } = stubOf(core, today, prefs);
  const { tone, icon } = MOODS[mood];
  return (
    <View
      style={{
        width: tall ? undefined : 96,
        flexDirection: tall ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: tall ? 8 : 0,
        padding: 8,
        borderStyle: 'dashed',
        borderColor: paint.dim,
        borderStartWidth: tall ? 0 : 1.5,
        borderTopWidth: tall ? 1.5 : 0,
      }}
    >
      <Icon name={icon} size={18} weight="semibold" color={paint[tone]} />
      {figure === null ? null : (
        <Txt kind={large ? 'days' : 'figure'} tone={tone}>
          {figure}
        </Txt>
      )}
      <Txt kind="small" tone={tone} style={{ textAlign: 'center', fontWeight: '600' }}>
        {unit}
      </Txt>
    </View>
  );
}
