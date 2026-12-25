import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { Say } from './Say.tsx';
import { SIZE, useColors, useLargeText } from './look.ts';

/** Dots from the name to the figure, as on a price board. */
function Dots() {
  const colors = useColors();
  // A dotted border has to go all the way round on iOS, so only its top edge is let through.
  return (
    <View style={{ flex: 1, minWidth: 14, height: 3, overflow: 'hidden', marginTop: 10 }}>
      <View
        style={{ height: 24, borderWidth: 2, borderStyle: 'dotted', borderColor: colors.soft }}
      />
    </View>
  );
}

/** One line of a ticket: symbol, name, dots, figure, and under it what else there is to say. */
export function Leader({
  icon,
  name,
  figure,
  below,
  spoken,
  selected,
  onPress,
}: {
  icon?: IconName;
  name: string;
  figure: string;
  below?: ReactNode;
  /** The line as a sentence, with units as words. */
  spoken: string;
  /** Set where one line of several is being worked on. */
  selected?: boolean;
  onPress?: () => void;
}) {
  const colors = useColors();
  const large = useLargeText();
  const line = (
    <>
      <View
        style={{
          flexDirection: large ? 'column' : 'row',
          alignItems: large ? 'flex-start' : 'center',
          gap: large ? 0 : 8,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 }}>
          {icon ? <Icon name={icon} size={18} color={colors.soft} /> : null}
          <Say as="line" style={{ flexShrink: 1 }}>
            {name}
          </Say>
        </View>
        {large ? null : <Dots />}
        <Say as="line">{figure}</Say>
      </View>
      {below ? <View style={{ paddingStart: icon && !large ? 28 : 0 }}>{below}</View> : null}
    </>
  );
  const frame = { minHeight: 52, justifyContent: 'center', paddingVertical: 6 } as const;
  if (!onPress)
    return (
      <View accessible accessibilityLabel={spoken} style={frame}>
        {line}
      </View>
    );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        frame,
        {
          minHeight: Math.max(52, SIZE.touch),
          backgroundColor: pressed ? colors.sheet : undefined,
        },
      ]}
    >
      {line}
    </Pressable>
  );
}

/** A symbol and a sentence: a state, a warning, a reason why there is no number. */
export function Remark({
  icon,
  title,
  children,
  under = false,
}: {
  icon: IconName;
  title?: string;
  children?: ReactNode;
  /** Only for a price under break-even. */
  under?: boolean;
}) {
  const colors = useColors();
  const color = under ? 'oxblood' : 'ink';
  return (
    <View style={{ flexDirection: 'row', gap: 10, paddingVertical: 4 }}>
      <Icon name={icon} size={20} color={colors[color]} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        {title ? (
          <Say as="action" color={color}>
            {title}
          </Say>
        ) : null}
        {children ? <Say color={title ? 'soft' : color}>{children}</Say> : null}
      </View>
    </View>
  );
}

export function Heading({ children }: { children: string }) {
  return (
    <Say as="line" accessibilityRole="header" style={{ marginTop: 18 }}>
      {children}
    </Say>
  );
}
