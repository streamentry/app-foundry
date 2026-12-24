import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { clockText } from '../domain/amount.ts';
import { figureGrowth, isLargeText, textGrowth } from '../domain/growth.ts';
import { handBack, handBackDelay } from '../domain/typing.ts';
import { h24 } from '../clock.ts';
import { tick } from '../haptics.ts';
import { CARD, PILL, figure, sides, useInk } from './theme.ts';
import { Figure, Glyph, Text } from './type.tsx';
import { useKeyboardVisible } from './useKeyboardVisible.ts';

export function IconButton({ icon, label, onPress, tone, disabled }: { icon: IconName; label: string; onPress: () => void; tone?: string; disabled?: boolean }) {
  const p = useInk();
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? p.press : 'transparent', opacity: disabled ? 0.35 : 1 })}>
      <Icon name={icon} size={22} color={tone ?? p.ink} weight="semibold" />
    </Pressable>
  );
}

/** `solid` is the one dominant action of a screen; `soft` is everything else. */
export function Button({ icon, label, spoken, onPress, kind = 'solid', disabled, danger, style }: {
  icon: IconName; label: string; spoken?: string; onPress: () => void; kind?: 'solid' | 'soft'; disabled?: boolean; danger?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const p = useInk();
  const solid = kind === 'solid';
  const color = solid ? p.onInk : danger ? p.out : p.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={spoken ?? label} accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [{ minHeight: solid ? 56 : 48, paddingHorizontal: 20, paddingVertical: 8, borderRadius: PILL, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        backgroundColor: solid ? p.ink : pressed ? p.rule : p.press, opacity: disabled ? 0.4 : solid && pressed ? 0.8 : 1 }, style]}>
      <Glyph name={icon} size={19} color={color} weight="semibold" />
      <Text style={{ color, fontSize: 17, fontWeight: '700', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}

export interface Choice<T extends string | number> { readonly value: T; readonly label: string; readonly spoken?: string; readonly icon?: IconName }

/** Single choice. The chosen chip is filled and carries a tick, so color is not the only cue. */
export function Chips<T extends string | number>({ choices, value, onChange, name }: { choices: readonly Choice<T>[]; value: T | null; onChange: (v: T) => void; name: string }) {
  const p = useInk();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={name} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {choices.map((c) => {
        const on = c.value === value;
        const icon = on ? 'check' : c.icon;
        return (
          <Pressable key={c.value} onPress={() => { if (!on) { tick(); onChange(c.value); } }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={c.spoken ?? c.label}
            style={({ pressed }) => ({ minHeight: 48, minWidth: 48, maxWidth: '100%', paddingHorizontal: 15, borderRadius: 24, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? p.ink : pressed ? p.rule : p.press })}>
            {icon ? <Glyph name={icon} size={15} color={on ? p.onInk : p.ink} weight="bold" /> : null}
            <Text style={{ color: on ? p.onInk : p.ink, fontSize: 16, fontWeight: '600', flexShrink: 1 }}>{c.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Label({ children }: { children: string }) {
  const p = useInk();
  return <Text style={{ color: p.muted, fontSize: 14, fontWeight: '700' }}>{children}</Text>;
}

/** `error` waits until the field is left or `showError` is set, so nothing is called wrong mid-word. */
export function Field({ label, error, showError, suffix, big, value = '', onChangeText, onBlur, onFocus, ...input }: TextInputProps & { label: string; error?: string | null; showError?: boolean; suffix?: string; big?: boolean }) {
  const p = useInk();
  const [left, setLeft] = useState(false);
  const [typed, setTyped] = useState(value);
  const [given, setGiven] = useState(value);
  const wait = handBackDelay({ value, typed, given });
  useEffect(() => {
    if (wait === null) return;
    const timer = setTimeout(() => { setTyped(value); setGiven(value); }, wait);
    return () => clearTimeout(timer);
  }, [value, wait]);
  const problem = error && (showError || left) ? error : null;
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: p.card, borderWidth: 2, borderColor: problem ? p.out : p.rule, borderRadius: 14, paddingHorizontal: 14 }}>
        <TextInput accessibilityLabel={suffix ? `${label}, ${suffix}` : label} accessibilityHint={problem ?? undefined} onFocus={(e) => { setLeft(false); onFocus?.(e); }} onBlur={(e) => { setLeft(true); onBlur?.(e); }} placeholderTextColor={p.muted} autoCorrect={false} returnKeyType="done" maxFontSizeMultiplier={big ? figureGrowth(30) : textGrowth(19)} {...input}
          {...handBack({ value, typed, given })} onChangeText={(v) => { setTyped(v); onChangeText?.(v); }}
          style={[{ flex: 1, minWidth: 0, minHeight: big ? 64 : 52, color: p.ink, fontSize: big ? 30 : 19, paddingVertical: 8 }, big ? figure : null]} />
        {suffix ? <Text style={{ color: p.muted, fontSize: 17, fontWeight: '600' }}>{suffix}</Text> : null}
      </View>
      {problem ? <Note live tone="out">{problem}</Note> : null}
    </View>
  );
}

/** A number changed in fixed steps, for wet or gloved hands. Screen readers get one adjustable control. */
export function Stepper({ label, text, spoken, onStep, canLess = true, canMore = true }: { label: string; text: string; spoken?: string; onStep: (by: 1 | -1) => void; canLess?: boolean; canMore?: boolean }) {
  const p = useInk();
  const step = (by: 1 | -1): void => { if (by === 1 ? canMore : canLess) { tick(); onStep(by); } };
  const side = (by: 1 | -1, on: boolean) => (
    <Pressable onPress={() => step(by)} disabled={!on} style={({ pressed }) => ({ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? p.rule : p.press, opacity: on ? 1 : 0.35 })}>
      <Icon name={by === 1 ? 'increment' : 'decrement'} size={22} color={p.ink} weight="bold" />
    </Pressable>
  );
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: spoken ?? text }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {side(-1, canLess)}
        <Figure size={26} color={p.ink} style={{ flex: 1, textAlign: 'center' }}>{text}</Figure>
        {side(1, canMore)}
      </View>
    </View>
  );
}

const QUARTER = 15;
/** A time of day in quarter hours. While it is not set, the first tap starts at `first` and nothing is assumed. */
export function TimeStepper({ label, minute, first = 0, onChange }: { label: string; minute: number | null; first?: number; onChange: (minute: number) => void }) {
  const move = (by: 1 | -1): void => {
    if (minute === null) { onChange(first); return; }
    const onGrid = minute % QUARTER === 0;
    const next = onGrid ? minute + by * QUARTER : (by === 1 ? Math.ceil(minute / QUARTER) : Math.floor(minute / QUARTER)) * QUARTER;
    onChange((next + 1440) % 1440);
  };
  return <Stepper label={label} text={minute === null ? '--:--' : clockText(minute, h24)} spoken={minute === null ? 'Not set' : undefined} onStep={move} />;
}

/** A one-line status with a symbol, so its meaning never rests on color. `live` is for what appears in answer to the user. */
export function Note({ tone, icon, live, children }: { tone: 'muted' | 'ready' | 'heat' | 'out'; icon?: IconName; live?: boolean; children: string }) {
  const p = useInk();
  const color = p[tone];
  return (
    <View accessible accessibilityLabel={children} accessibilityLiveRegion={live ? 'polite' : 'none'} style={{ flexDirection: 'row', gap: 7, alignItems: 'center' }}>
      <Glyph name={icon ?? (tone === 'ready' ? 'done' : tone === 'muted' ? 'info' : 'warning')} size={16} color={color} />
      <Text style={{ color, fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{children}</Text>
    </View>
  );
}

/**
 * Holds the main action below the scrolling part, clear of the home indicator or the keyboard. At the largest text
 * sizes the action waits until the keyboard closes, so the field being typed in stays visible.
 */
export function Footer({ children }: { children: ReactNode }) {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const typing = useKeyboardVisible();
  const large = isLargeText(useWindowDimensions().fontScale);
  if (large && typing) return null;
  return <View style={{ gap: 10, ...sides(inset), paddingTop: 10, paddingBottom: typing ? 10 : Math.max(inset.bottom, 14), backgroundColor: p.ground }}>{children}</View>;
}

export function Heading({ children }: { children: string }) {
  const p = useInk();
  return <Text accessibilityRole="header" style={{ color: p.ink, fontSize: 19, fontWeight: '800' }}>{children}</Text>;
}

export function Card({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'ready' | 'heat' | 'out' }) {
  const p = useInk();
  return <View style={[{ backgroundColor: tone === 'ready' ? p.readyWash : tone === 'heat' ? p.heatWash : tone === 'out' ? p.outWash : p.card, borderRadius: CARD, padding: 16 }, style]}>{children}</View>;
}
