import type { ReactNode } from 'react';
import { Pressable, Switch, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { Say } from './Say.tsx';
import { SIZE, useColors } from './look.ts';
import type { Palette } from './palette.ts';
import { SPOKEN } from '../words.ts';

/**
 * `main`: the one enamel sign of a page, oxblood with a light rim. `key`: a dark slab on the counter. `plain`: words and
 * a symbol on the paper, with a rule under them.
 */
type Make = 'main' | 'key' | 'plain';
const FRONT: Readonly<Record<Make, keyof Palette>> = { main: 'onox', key: 'chalk', plain: 'ink' };

function useMake(make: Make, pressed: boolean): ViewStyle {
  const c = useColors();
  if (make === 'plain')
    return {
      borderBottomWidth: 2,
      borderColor: c.ink,
      backgroundColor: pressed ? c.sheet : undefined,
    };
  return {
    borderRadius: SIZE.corner,
    borderWidth: 2,
    borderColor: make === 'main' ? c.chalk : c.key,
    backgroundColor: make === 'main' ? c.oxblood : c.key,
    opacity: pressed ? 0.75 : 1,
  };
}
function Face({ make, pressed, children }: { make: Make; pressed: boolean; children: ReactNode }) {
  return (
    <View
      style={[
        {
          flexGrow: 1,
          minHeight: make === 'plain' ? SIZE.touch : SIZE.wet,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          paddingHorizontal: make === 'plain' ? 4 : 14,
          paddingVertical: 8,
        },
        useMake(make, pressed),
      ]}
    >
      {children}
    </View>
  );
}

/** A button with words. `spoken` begins with the visible label and says the rest. */
export function SlabButton({
  label,
  icon,
  onPress,
  make = 'main',
  spoken = label,
  disabled = false,
  style,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  make?: Make;
  spoken?: string;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[{ opacity: disabled ? 0.45 : 1 }, style]}
    >
      {({ pressed }) => (
        <Face make={make} pressed={pressed}>
          <Icon name={icon} size={20} color={colors[FRONT[make]]} />
          <Say as="action" color={FRONT[make]} style={{ flexShrink: 1 }}>
            {label}
          </Say>
        </Face>
      )}
    </Pressable>
  );
}

/** A symbol everybody knows, without words. */
export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
  color = 'ink',
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  color?: keyof Palette;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: SIZE.touch,
        height: SIZE.touch,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.35 : pressed ? 0.55 : 1,
      })}
    >
      <Icon name={icon} size={24} color={colors[color]} />
    </Pressable>
  );
}

/** One of a few. The chosen one is reversed and carries a check, so that it shows without color. */
export function Either<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { readonly value: T; readonly label: string; readonly icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
    >
      {options.map((o) => {
        const chosen = o.value === value;
        const mark = chosen ? 'check' : o.icon;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: chosen }}
            accessibilityLabel={o.label}
            onPress={() => onChange(o.value)}
            style={{
              flexGrow: 1,
              minHeight: SIZE.touch,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: SIZE.corner,
              backgroundColor: chosen ? colors.ink : colors.sheet,
            }}
          >
            {mark ? (
              <Icon name={mark} size={18} color={chosen ? colors.paper : colors.soft} />
            ) : null}
            <Say as="action" color={chosen ? 'paper' : 'ink'} style={{ flexShrink: 1 }}>
              {o.label}
            </Say>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A value between a minus and a plus. A screen reader can also swipe it up and down. */
export function Dial({
  label,
  value,
  spoken = value,
  less,
  more,
}: {
  label: string;
  value: string;
  spoken?: string;
  /** Null at the end of the range. */
  less: (() => void) | null;
  more: (() => void) | null;
}) {
  const step = (work: (() => void) | null, icon: IconName, spoken: string) => (
    <IconButton icon={icon} label={spoken} disabled={work === null} onPress={() => work?.()} />
  );
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: spoken }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        (nativeEvent.actionName === 'increment' ? more : less)?.()
      }
      style={{ flexDirection: 'row', alignItems: 'center' }}
    >
      {step(less, 'decrement', SPOKEN.less(label))}
      <Say as="line" style={{ flexShrink: 1, textAlign: 'center', minWidth: 72 }}>
        {value}
      </Say>
      {step(more, 'increment', SPOKEN.more(label))}
    </View>
  );
}

/** A line with a switch at its end; the whole line can be pressed. */
export function SwitchLine({
  icon,
  label,
  note,
  on,
  onChange,
  disabled = false,
}: {
  icon: IconName;
  label: string;
  note?: string;
  on: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={note}
      accessibilityState={{ checked: on, disabled }}
      disabled={disabled}
      onPress={() => onChange(!on)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: SIZE.wet,
        paddingVertical: 6,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <Icon name={icon} size={22} color={colors.soft} />
      <View style={{ flex: 1 }}>
        <Say>{label}</Say>
        {note ? (
          <Say as="small" color="soft">
            {note}
          </Say>
        ) : null}
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch
          value={on}
          trackColor={{ false: colors.rule, true: colors.ink }}
          thumbColor={colors.sheet}
        />
      </View>
    </Pressable>
  );
}
