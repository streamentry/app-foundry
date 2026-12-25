import type { ReactNode } from 'react';
import { Pressable, Switch, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { TOUCH, useInk } from './look.ts';
import { Say, type Shade } from './Say.tsx';

type Press = {
  readonly label: string;
  readonly icon: IconName;
  /** The full meaning, when the label is not enough for somebody who only hears it. */
  readonly spoken?: string;
  readonly hint?: string;
  readonly off?: boolean;
  readonly onPress: () => void;
};

/** The one thing to do on a page: filled, and wide where it stands alone. */
export function CueButton({
  label,
  icon,
  spoken,
  hint,
  off = false,
  onPress,
  tall = false,
}: Press & { tall?: boolean }) {
  const ink = useInk();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: tall ? 76 : 52,
        paddingHorizontal: 22,
        paddingVertical: 10,
        borderRadius: 14,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        backgroundColor: ink.cue,
        opacity: off ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      <Icon name={icon} size={tall ? 26 : 20} color={ink.oncue} weight="semibold" />
      <Say as={tall ? 'title' : 'key'} shade="oncue" style={{ flexShrink: 1 }}>
        {label}
      </Say>
    </Pressable>
  );
}

/** Everything else that has a word: quiet, with an edge. */
export function PlainButton({
  label,
  icon,
  spoken,
  hint,
  off = false,
  onPress,
  shade = 'ink',
}: Press & { shade?: Shade }) {
  const ink = useInk();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityHint={hint}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: TOUCH,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 14,
        borderWidth: 1,
        borderColor: ink.pencil,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: pressed ? ink.line : ink.sheet,
        opacity: off ? 0.45 : 1,
      })}
    >
      <Icon name={icon} size={18} color={ink[shade]} />
      <Say as="key" shade={shade} style={{ flexShrink: 1 }}>
        {label}
      </Say>
    </Pressable>
  );
}

/** A symbol everybody knows. The label is what a screen reader says. */
export function IconButton({
  label,
  icon,
  off = false,
  onPress,
  shade = 'cue',
}: Omit<Press, 'spoken'> & { shade?: Shade }) {
  const ink = useInk();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TOUCH,
        height: TOUCH,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? ink.line : 'transparent',
        opacity: off ? 0.35 : 1,
      })}
    >
      <Icon name={icon} size={22} color={ink[shade]} />
    </Pressable>
  );
}

/** One of several, or a thing that is on or off. The check mark says it without the color. */
export function PickChip({
  label,
  on,
  onPress,
  role = 'radio',
  tint,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  role?: 'radio' | 'checkbox';
  tint?: string;
}) {
  const ink = useInk();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: TOUCH,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: on ? 2 : 1,
        borderColor: on ? ink.cue : ink.pencil,
        backgroundColor: pressed ? ink.line : ink.sheet,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
      })}
    >
      {tint ? (
        <View style={{ width: 6, height: 22, borderRadius: 3, backgroundColor: tint }} />
      ) : null}
      {on ? <Icon name="check" size={16} color={ink.cue} weight="bold" /> : null}
      <Say as={on ? 'key' : 'body'} style={{ flexShrink: 1 }}>
        {label}
      </Say>
    </Pressable>
  );
}
export const Chips = ({ children, radio = false }: { children: ReactNode; radio?: boolean }) => (
  <View
    accessibilityRole={radio ? 'radiogroup' : undefined}
    style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
  >
    {children}
  </View>
);

/** A number between two steps. A screen reader can swipe it up and down as one control. */
export function Steps({
  label,
  value,
  spoken,
  onStep,
  low = false,
  high = false,
}: {
  label: string;
  value: string;
  spoken?: string;
  onStep: (by: 1 | -1) => void;
  low?: boolean;
  high?: boolean;
}) {
  const ink = useInk();
  const side = (by: 1 | -1, off: boolean): ReactNode => (
    <Pressable
      disabled={off}
      onPress={() => onStep(by)}
      style={({ pressed }) => ({
        width: TOUCH,
        height: TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? ink.line : 'transparent',
        opacity: off ? 0.35 : 1,
      })}
    >
      <Icon name={by < 0 ? 'decrement' : 'increment'} size={20} color={ink.cue} weight="bold" />
    </Pressable>
  );
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: spoken ?? value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        if (actionName === 'increment' && !high) onStep(1);
        if (actionName === 'decrement' && !low) onStep(-1);
      }}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: ink.pencil,
        backgroundColor: ink.sheet,
        overflow: 'hidden',
      }}
    >
      {side(-1, low)}
      <Say as="figure" style={{ minWidth: 74, textAlign: 'center' }}>
        {value}
      </Say>
      {side(1, high)}
    </View>
  );
}

/** A line with a symbol, a word, a short note and a switch. All of it can be pressed. */
export function SwitchLine({
  icon,
  label,
  note,
  on,
  onChange,
}: {
  icon: IconName;
  label: string;
  note?: string;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const ink = useInk();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={note}
      accessibilityState={{ checked: on }}
      onPress={() => onChange(!on)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingVertical: 6,
      }}
    >
      <Icon name={icon} size={22} color={ink.pencil} />
      <View style={{ flex: 1 }}>
        <Say>{label}</Say>
        {note ? (
          <Say as="small" shade="pencil">
            {note}
          </Say>
        ) : null}
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch value={on} trackColor={{ true: ink.cue, false: ink.line }} thumbColor={ink.sheet} />
      </View>
    </Pressable>
  );
}

/** A status: symbol, word and color, never the color alone. */
export function Flag({ icon, words, shade }: { icon: IconName; words: string; shade: Shade }) {
  const ink = useInk();
  const style: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 };
  return (
    <View style={style}>
      <Icon name={icon} size={16} color={ink[shade]} weight="semibold" />
      <Say as="small" shade={shade} style={{ fontWeight: '600', flexShrink: 1 }}>
        {words}
      </Say>
    </View>
  );
}
