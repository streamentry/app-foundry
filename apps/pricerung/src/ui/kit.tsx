import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, TextInput, View, useWindowDimensions, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { handBack, handBackDelay } from '../domain/typing.ts';
import { tick } from '../haptics.ts';
import { figureGrowth, isLargeText, textGrowth } from '../domain/growth.ts';
import { Glyph, Text } from './type.tsx';
import { EDGE, RADIUS, figure, sides, useInk } from './theme.ts';
import { useKeyboardVisible } from './useKeyboardVisible.ts';

export function IconButton({ icon, label, onPress, tone }: { icon: IconName; label: string; onPress: () => void; tone?: string }) {
  const p = useInk();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: RADIUS, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? p.press : 'transparent' })}>
      <Icon name={icon} size={23} color={tone ?? p.ink} weight="semibold" />
    </Pressable>
  );
}

/** `solid` is the one dominant action of a screen; `plain` is everything else. */
export function ActionButton({ icon, label, spoken, onPress, kind = 'solid', disabled, danger, style }: {
  icon: IconName; label: string; spoken?: string; onPress: () => void; kind?: 'solid' | 'plain'; disabled?: boolean; danger?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const p = useInk();
  const solid = kind === 'solid';
  const color = solid ? p.onInk : danger ? p.high : p.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={spoken ?? label} accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [{ minHeight: solid ? 54 : 48, paddingHorizontal: 16, paddingVertical: 8, borderRadius: RADIUS, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
        backgroundColor: solid ? p.ink : pressed ? p.press : 'transparent', borderWidth: EDGE, borderColor: danger && !solid ? p.high : p.ink, opacity: disabled ? 0.4 : solid && pressed ? 0.8 : 1 }, style]}>
      <Glyph name={icon} size={19} color={color} weight="semibold" />
      <Text style={{ color, fontSize: 17, fontWeight: '700', flexShrink: 1 }}>{label}</Text>
    </Pressable>
  );
}

export interface Choice<T extends string | number> { readonly value: T; readonly label: string; readonly spoken?: string }

/** Single choice as label stamps; the chosen one is printed solid and carries a tick for non-color cue. */
export function Stamps<T extends string | number>({ choices, value, onChange, name }: { choices: readonly Choice<T>[]; value: T | null; onChange: (v: T) => void; name: string }) {
  const p = useInk();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={name} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {choices.map((c) => {
        const on = c.value === value;
        return (
          <Pressable key={c.value} onPress={() => { if (!on) { tick(); onChange(c.value); } }} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={c.spoken ?? c.label}
            style={({ pressed }) => ({ minHeight: 48, minWidth: 48, maxWidth: '100%', paddingHorizontal: 13, borderRadius: RADIUS, borderWidth: on ? EDGE : 1, borderColor: on ? p.ink : p.rule, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center',
              backgroundColor: on ? p.ink : pressed ? p.press : p.label })}>
            {on ? <Glyph name="check" size={14} color={p.onInk} weight="bold" /> : null}
            <Text style={{ color: on ? p.onInk : p.ink, fontSize: 16, fontWeight: '600', flexShrink: 1 }}>{c.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** `error` waits until the field is left or `showError` is set, so nothing is called wrong mid-word. */
export function Field({ label, note, error, showError, suffix, big, value = '', onChangeText, onBlur, onFocus, ...input }: TextInputProps & { label: string; note?: string | null; error?: string | null; showError?: boolean; suffix?: string; big?: boolean }) {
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
      <Text style={{ color: p.muted, fontSize: 14, fontWeight: '700' }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: p.label, borderWidth: EDGE, borderColor: problem ? p.high : p.ink, borderRadius: RADIUS, paddingHorizontal: 14 }}>
        <TextInput accessibilityLabel={label} accessibilityHint={problem ?? note ?? undefined} onFocus={(e) => { setLeft(false); onFocus?.(e); }} onBlur={(e) => { setLeft(true); onBlur?.(e); }} placeholderTextColor={p.muted} autoCorrect={false} returnKeyType="done" maxFontSizeMultiplier={big ? figureGrowth(28) : textGrowth(19)} {...input}
          {...handBack({ value, typed, given })} onChangeText={(v) => { setTyped(v); onChangeText?.(v); }}
          style={[{ flex: 1, minHeight: big ? 60 : 52, color: p.ink, fontSize: big ? 28 : 19, paddingVertical: 8 }, big ? figure : null]} />
        {suffix ? <Text style={{ color: p.muted, fontSize: 17, fontWeight: '600' }}>{suffix}</Text> : null}
      </View>
      {problem ? <Note tone="high">{problem}</Note> : note ? <Note tone="best">{note}</Note> : null}
    </View>
  );
}

/** A one-line status with a symbol, so its meaning never rests on color. */
export function Note({ tone, children }: { tone: 'muted' | 'best' | 'high'; children: string }) {
  const p = useInk();
  const color = p[tone];
  return (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={children} style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
      <Glyph name={tone === 'best' ? 'done' : tone === 'high' ? 'warning' : 'info'} size={16} color={color} />
      <Text style={{ color, fontSize: 15, fontWeight: '600', flexShrink: 1 }}>{children}</Text>
    </View>
  );
}

/**
 * Holds the main action below the scrolling part, clear of the home indicator or the keyboard. `live` is a result that
 * changes with typing. At the largest text sizes the keyboard and the action would leave no room for the field being
 * typed in, so the action waits until the keyboard closes.
 */
export function Footer({ live, children }: { live?: ReactNode; children: ReactNode }) {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const typing = useKeyboardVisible();
  const cramped = isLargeText(useWindowDimensions().fontScale) && typing;
  if (cramped && !live) return null;
  return <View style={{ gap: 10, ...sides(inset), paddingTop: 10, paddingBottom: typing ? 10 : Math.max(inset.bottom, 14), borderTopWidth: EDGE, borderColor: p.ink, backgroundColor: p.ground }}>{live}{cramped ? null : children}</View>;
}

export function Heading({ children }: { children: string }) {
  const p = useInk();
  return <Text accessibilityRole="header" style={{ color: p.ink, fontSize: 19, fontWeight: '800' }}>{children}</Text>;
}

/** A printed label: thick black edge, square corners. */
export function LabelCard({ children, style, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'best' | 'high' }) {
  const p = useInk();
  return (
    <View style={[{ backgroundColor: tone === 'best' ? p.bestWash : tone === 'high' ? p.highWash : p.label, borderWidth: EDGE, borderColor: tone ? p[tone] : p.ink, borderRadius: RADIUS, padding: 14 }, style]}>
      {children}
    </View>
  );
}

export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  const p = useInk();
  return (
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 36, paddingHorizontal: 20 }}>
      <View style={{ width: 96, height: 96, borderWidth: 3, borderColor: p.ink, borderRadius: RADIUS, alignItems: 'center', justifyContent: 'center', backgroundColor: p.label }}>
        <Icon name={icon} size={46} color={p.ink} weight="light" />
      </View>
      <Text style={{ color: p.ink, fontSize: 20, fontWeight: '800', textAlign: 'center' }}>{title}</Text>
      {children}
    </View>
  );
}
