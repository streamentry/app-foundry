import { useEffect, useRef, type ReactNode } from 'react';
import {
  Pressable,
  Switch,
  Text,
  View,
  type AccessibilityActionEvent,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { textLimit } from '../core/scale.ts';
import { tapped } from '../feedback.ts';
import type { Palette } from './palette.ts';
import { RADIUS, rounded, usePalette, useStacked } from './theme.ts';

type Tone = 'ink' | 'soft' | 'marker' | 'done' | 'alert' | 'onMarker' | 'onMat';

/** All text goes through here, so it follows the phone's text size up to a limit that fits its role. */
export function Txt({
  size = 17,
  tone = 'ink',
  bold,
  figure,
  style,
  ...rest
}: Omit<TextProps, 'style'> & {
  size?: number;
  tone?: Tone;
  bold?: boolean;
  figure?: boolean;
  style?: StyleProp<TextStyle>;
}) {
  const p = usePalette();
  return (
    <Text
      maxFontSizeMultiplier={textLimit(size)}
      {...rest}
      style={[
        { color: p[tone], fontSize: size },
        bold ? { fontWeight: '600' } : null,
        figure ? [rounded, { fontVariant: ['tabular-nums'] }] : null,
        style,
      ]}
    />
  );
}

export const Heading = ({ children }: { children: string }) => (
  <Txt accessibilityRole="header" size={20} figure>
    {children}
  </Txt>
);

export function IconButton({
  icon,
  label,
  onPress,
  tone = 'ink',
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: Tone;
  disabled?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
        backgroundColor: pressed ? p.press : 'transparent',
      })}
    >
      <Icon name={icon} size={23} color={p[tone]} weight="medium" />
    </Pressable>
  );
}

/** `main` is the one dominant action of a screen. */
export function ActionButton({
  icon,
  label,
  spoken,
  onPress,
  main,
  danger,
  disabled,
  style,
}: {
  icon: IconName;
  label: string;
  spoken?: string;
  onPress: () => void;
  main?: boolean;
  danger?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const p = usePalette();
  const tone: Tone = main ? 'onMarker' : danger ? 'alert' : 'ink';
  const face = (pressed: boolean): ViewStyle =>
    main
      ? { backgroundColor: p.marker, opacity: disabled ? 0.4 : pressed ? 0.8 : 1 }
      : { backgroundColor: pressed ? p.press : p.panel, opacity: disabled ? 0.4 : 1 };
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        {
          minHeight: main ? 56 : 48,
          borderRadius: 28,
          paddingHorizontal: 22,
          paddingVertical: 8,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 9,
        },
        face(pressed),
        style,
      ]}
    >
      <Icon name={icon} size={20} color={p[tone]} weight="semibold" />
      <Txt tone={tone} bold style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePalette();
  return (
    <View style={[{ backgroundColor: p.panel, borderRadius: RADIUS, padding: 16, gap: 14 }, style]}>
      {children}
    </View>
  );
}

export interface Option<T> {
  readonly value: T;
  readonly label: string;
  readonly spoken?: string;
}

/** One choice out of a few. The chosen one also carries a check, so it does not rest on color. */
export function Options<T extends string | number>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: readonly Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
}) {
  const p = usePalette();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={name}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => {
              if (!on) {
                tapped();
                onChange(o.value);
              }
            }}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.spoken ?? o.label}
            style={({ pressed }) => ({
              minHeight: 48,
              minWidth: 52,
              borderRadius: 24,
              paddingHorizontal: 15,
              paddingVertical: 6,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              borderWidth: on ? 2 : 1,
              borderColor: on ? p.ink : p.edge,
              backgroundColor: pressed ? p.press : p.panel,
            })}
          >
            {on ? <Icon name="check" size={15} color={p.ink} weight="bold" /> : null}
            <Txt size={16} bold={on} style={{ flexShrink: 1 }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const HOLD_AFTER = 400;
const HOLD_EVERY = 90;

/** Repeats an action while a button is held down. A button that turns off under the finger never reports its release. */
function useHold(action: () => void, off: boolean) {
  const latest = useRef(action);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    latest.current = action;
  });
  const stop = (): void => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => stop, []);
  useEffect(() => {
    if (off) stop();
  }, [off]);
  const again = (): void => {
    latest.current();
    timer.current = setTimeout(again, HOLD_EVERY);
  };
  return {
    onPress: () => latest.current(),
    onLongPress: again,
    delayLongPress: HOLD_AFTER,
    onPressOut: stop,
  };
}

/** A value with minus and plus. Screen readers get one adjustable control instead of two buttons. */
export function Stepper({
  icon,
  label,
  value,
  spoken,
  onStep,
  atMin,
  atMax,
}: {
  icon: IconName;
  label: string;
  value: string;
  spoken?: string;
  onStep: (direction: 1 | -1) => void;
  atMin: boolean;
  atMax: boolean;
}) {
  const p = usePalette();
  const stacked = useStacked();
  const less = useHold(() => onStep(-1), atMin);
  const more = useHold(() => onStep(1), atMax);
  const act = (e: AccessibilityActionEvent): void =>
    onStep(e.nativeEvent.actionName === 'increment' ? 1 : -1);
  const button = (
    name: 'decrement' | 'increment',
    hold: ReturnType<typeof useHold>,
    off: boolean,
  ) => (
    <Pressable
      {...hold}
      disabled={off}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: 24,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? p.press : p.ground,
        opacity: off ? 0.4 : 1,
      })}
    >
      <Icon name={name} size={20} color={p.ink} weight="bold" />
    </Pressable>
  );
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: spoken ?? value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={act}
      style={{
        minHeight: 48,
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'flex-start' : 'center',
        gap: stacked ? 4 : 10,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          flex: stacked ? undefined : 1,
        }}
      >
        <Icon name={icon} size={19} color={p.soft} />
        <Txt style={{ flexShrink: 1 }}>{label}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        {button('decrement', less, atMin)}
        <Txt size={18} figure style={{ minWidth: 88, textAlign: 'center' }}>
          {value}
        </Txt>
        {button('increment', more, atMax)}
      </View>
    </View>
  );
}

export function SwitchRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: IconName;
  label: string;
  value: boolean;
  onChange: (on: boolean) => void;
}) {
  const p = usePalette();
  return (
    <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name={icon} size={20} color={p.soft} />
      <Txt style={{ flex: 1 }}>{label}</Txt>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: p.done, false: p.edge }}
      />
    </View>
  );
}

export function LinkRow({
  icon,
  label,
  onPress,
  danger,
  disabled,
  away,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  danger?: boolean;
  disabled?: boolean;
  /** Opens a web page. */ away?: boolean;
}) {
  const p = usePalette();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={away ? 'link' : 'button'}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({
        minHeight: 50,
        borderRadius: 10,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        opacity: disabled ? 0.4 : 1,
        backgroundColor: pressed ? p.press : 'transparent',
      })}
    >
      <Icon name={icon} size={20} color={danger ? p.alert : p.soft} />
      <Txt tone={danger ? 'alert' : 'ink'} style={{ flex: 1 }}>
        {label}
      </Txt>
      {away ? <Icon name="chevronRight" size={14} color={p.soft} /> : null}
    </Pressable>
  );
}

/** One line of status with a symbol. */
export function Note({
  icon,
  tone = 'soft',
  children,
}: {
  icon: IconName;
  tone?: 'soft' | 'done' | 'alert' | 'onMat';
  children: string;
}) {
  const p: Palette = usePalette();
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={children}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}
    >
      <Icon name={icon} size={16} color={p[tone]} />
      <Txt size={15} tone={tone} style={{ flexShrink: 1 }}>
        {children}
      </Txt>
    </View>
  );
}

/** A state with nothing to list: one picture, one line, one action. */
export function Blank({
  art,
  title,
  hint,
  children,
}: {
  art: ReactNode;
  title: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingVertical: 28, paddingHorizontal: 24 }}>
      {art}
      <Txt accessibilityRole="header" size={24} figure style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      {hint ? (
        <Txt tone="soft" style={{ textAlign: 'center' }}>
          {hint}
        </Txt>
      ) : null}
      {children}
    </View>
  );
}
