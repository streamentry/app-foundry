import type { ReactNode } from 'react';
import {
  Pressable,
  Switch,
  View,
  type AccessibilityRole,
  type AccessibilityState,
  type ViewStyle,
} from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { TOUCH, useInk } from './look.ts';
import type { Palette } from './palette.ts';
import { Words, type Tone } from './Words.tsx';

/**
 * Everything that can be pressed is a skein: a fully round shape that is empty (outline), wound (filled) or bare. The
 * dress says which, and one component draws them all, so that they press, dim and speak alike.
 */
type Dress = 'wound' | 'outline' | 'bare';
const shapeOf = (dress: Dress, ink: Palette, tone: Tone, down: boolean): ViewStyle => ({
  borderRadius: 999,
  borderWidth: dress === 'bare' ? 0 : 1.5,
  borderColor: ink[tone],
  backgroundColor: dress === 'wound' ? ink[tone] : down ? ink.rule : 'transparent',
});

function Skein(props: {
  dress: Dress;
  tone: Tone;
  spoken: string;
  onPress: () => void;
  off?: boolean;
  role?: AccessibilityRole;
  state?: AccessibilityState;
  size: ViewStyle;
  children: ReactNode;
}) {
  const ink = useInk();
  const { dress, tone, off = false, size } = props;
  return (
    <Pressable
      disabled={off}
      onPress={props.onPress}
      accessibilityRole={props.role ?? 'button'}
      accessibilityState={{ ...props.state, disabled: off }}
      accessibilityLabel={props.spoken}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
        shapeOf(dress, ink, tone, pressed),
        { opacity: off ? 0.4 : pressed && dress === 'wound' ? 0.75 : 1 },
        size,
      ]}
    >
      {props.children}
    </Pressable>
  );
}

type Labeled = {
  readonly label: string;
  readonly icon: IconName;
  /** What a screen reader says when the short label is not enough. Begins with the label. */
  readonly spoken?: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
};
function Inside({
  icon,
  label,
  tone,
  large,
}: {
  icon: IconName;
  label: string;
  tone: Tone;
  large: boolean;
}) {
  const ink = useInk();
  return (
    <>
      <Icon name={icon} size={large ? 20 : 18} color={ink[tone]} />
      <Words set="action" tone={tone} style={{ flexShrink: 1, fontSize: large ? 17 : 16 }}>
        {label}
      </Words>
    </>
  );
}

/** The one filled button of a page. */
export const MainButton = ({ label, icon, spoken = label, onPress, disabled }: Labeled) => (
  <Skein
    dress="wound"
    tone="madder"
    spoken={spoken}
    onPress={onPress}
    off={disabled}
    size={{ minHeight: 54, paddingHorizontal: 26, paddingVertical: 10 }}
  >
    <Inside large icon={icon} label={label} tone="onfill" />
  </Skein>
);

export const SoftButton = ({
  tone = 'madder',
  label,
  icon,
  spoken = label,
  onPress,
  disabled,
}: Labeled & { tone?: Tone }) => (
  <Skein
    dress="outline"
    tone={tone}
    spoken={spoken}
    onPress={onPress}
    off={disabled}
    size={{ minHeight: TOUCH, paddingHorizontal: 18, paddingVertical: 8 }}
  >
    <Inside large={false} icon={icon} label={label} tone={tone} />
  </Skein>
);

/** A bare symbol, for actions everybody knows. With a ring where it changes an amount. */
export function IconButton({
  icon,
  label,
  onPress,
  disabled,
  ringed = false,
}: Labeled & { ringed?: boolean }) {
  const ink = useInk();
  return (
    <Skein
      dress={ringed ? 'outline' : 'bare'}
      tone="soft"
      spoken={label}
      onPress={onPress}
      off={disabled}
      size={{ width: TOUCH, height: TOUCH }}
    >
      <Icon name={icon} size={22} color={ink.madder} />
    </Skein>
  );
}

/** One of several, or a filter. The chosen one is wound and carries a check. */
export function Choice({
  label,
  chosen,
  onPress,
  role = 'radio',
}: {
  label: string;
  chosen: boolean;
  onPress: () => void;
  role?: AccessibilityRole;
}) {
  const ink = useInk();
  return (
    <Skein
      dress={chosen ? 'wound' : 'outline'}
      tone={chosen ? 'madder' : 'soft'}
      spoken={label}
      onPress={onPress}
      role={role}
      state={role === 'radio' ? { checked: chosen } : { selected: chosen }}
      size={{ minHeight: TOUCH, paddingHorizontal: 16, paddingVertical: 6 }}
    >
      {chosen ? <Icon name="check" size={16} color={ink.onfill} /> : null}
      <Words tone={chosen ? 'onfill' : 'ink'} style={{ flexShrink: 1 }}>
        {label}
      </Words>
    </Skein>
  );
}

/** A line with a switch at its end. The whole line can be pressed. */
export function Toggle({
  label,
  note,
  icon,
  on,
  onChange,
}: {
  label: string;
  note?: string;
  icon: IconName;
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  const ink = useInk();
  const line: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 60,
    paddingVertical: 6,
  };
  return (
    <Pressable
      style={line}
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      accessibilityHint={note}
    >
      <Icon name={icon} size={22} color={ink.soft} />
      <View style={{ flex: 1 }}>
        <Words>{label}</Words>
        {note ? (
          <Words set="small" tone="soft">
            {note}
          </Words>
        ) : null}
      </View>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Switch
          value={on}
          thumbColor={ink.band}
          trackColor={{ false: ink.rule, true: ink.madder }}
        />
      </View>
    </Pressable>
  );
}
