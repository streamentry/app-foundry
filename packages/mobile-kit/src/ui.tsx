import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import { getBrandTheme, type BrandTheme, type Palette } from '@foundry/design-system';
import { Icon, type IconName } from '@foundry/icons';
import { asLocalDate, dayKey, niceDay, timeAsDate, timeString } from './dates';

export function useProductTheme(id: string): { theme: BrandTheme; p: Palette } {
  const dark = useColorScheme() === 'dark';
  const theme = getBrandTheme(id);
  if (!theme) throw new Error('Missing design identity ' + id);
  return { theme, p: theme.colors[dark ? 'dark' : 'light'] };
}

export function Screen({
  p, children, inset = 20, maxWidth = 700,
}: { p: Palette; children: ReactNode; inset?: number; maxWidth?: number }) {
  return <SafeAreaView style={{ flex: 1, backgroundColor: p.canvas }}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{
      padding: inset, paddingBottom: 64, width: '100%', maxWidth, alignSelf: 'center', gap: 20,
    }}>{children}</ScrollView>
  </SafeAreaView>;
}

export type TapKind = 'primary' | 'quiet' | 'danger';

const DANGER_ON_LIGHT = '#9D332A';
const DANGER_ON_DARK = '#FF9C8E';

function isDarkSurface(hex: string): boolean {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return false;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b! < 0.4;
}

/** Destructive red that keeps text contrast on both light and dark surfaces. */
export function dangerColor(p: Palette): string {
  return isDarkSurface(p.surface) ? DANGER_ON_DARK : DANGER_ON_LIGHT;
}

function tapForeground(p: Palette, kind: TapKind): string {
  return kind === 'primary' ? p.onAccent : kind === 'danger' ? dangerColor(p) : p.ink;
}

/**
 * A text button. Keep labels to one to three words: a verb, or verb + object
 * ("Save", "Add entry"). Pair it with an icon when the action has a familiar symbol.
 */
export function Tap({
  p, label, onPress, kind = 'primary', disabled = false, icon, accessibilityLabel, accessibilityHint,
}: {
  p: Palette; label: string; onPress: () => void; kind?: TapKind; disabled?: boolean; icon?: IconName;
  /** Longer spoken name when the short visible label needs context, e.g. "Edit Spring service". */
  accessibilityLabel?: string;
  accessibilityHint?: string;
}) {
  const foreground = tapForeground(p, kind);
  return <Pressable
    accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} accessibilityHint={accessibilityHint}
    accessibilityState={{ disabled }}
    disabled={disabled} onPress={onPress} style={({ pressed }) => ({
      minHeight: 48, borderRadius: kind === 'quiet' ? 12 : 14, borderWidth: 1,
      borderColor: kind === 'danger' ? dangerColor(p) : kind === 'primary' ? p.accent : p.border,
      backgroundColor: kind === 'primary' ? p.accent : p.surface,
      opacity: disabled ? 0.45 : pressed ? 0.78 : 1, transform: [{ scale: pressed ? 0.98 : 1 }],
      flexDirection: 'row', gap: 8,
      justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12,
    })}>
      {icon ? <Icon name={icon} size={19} weight="semibold" color={foreground} /> : null}
      <Text style={{ color: foreground, fontWeight: '800', fontSize: 16, textAlign: 'center' }}>{label}</Text>
    </Pressable>;
}

/**
 * An icon-only button with a 48pt target. Use it only for actions whose symbol is
 * universally understood (edit, delete, share, add, close, settings). `label` is
 * required: it is what screen readers announce.
 */
export function IconButton({
  p, icon, label, onPress, kind = 'quiet', disabled = false, size = 48,
}: {
  p: Palette; icon: IconName; label: string; onPress: () => void;
  kind?: TapKind | 'plain'; disabled?: boolean; size?: number;
}) {
  const filled = kind === 'primary';
  const color = kind === 'plain' ? p.accent : tapForeground(p, kind);
  return <Pressable
    accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
    hitSlop={size < 48 ? (48 - size) / 2 : undefined}
    disabled={disabled} onPress={onPress} style={({ pressed }) => ({
      width: size, height: size, borderRadius: size / 2,
      borderWidth: kind === 'plain' || filled ? 0 : 1,
      borderColor: kind === 'danger' ? dangerColor(p) : p.border,
      backgroundColor: filled ? p.accent : kind === 'plain' ? 'transparent' : p.surface,
      opacity: disabled ? 0.4 : pressed ? 0.7 : 1, transform: [{ scale: pressed ? 0.94 : 1 }],
      justifyContent: 'center', alignItems: 'center',
    })}>
      <Icon name={icon} size={Math.round(size * 0.44)} weight="semibold" color={color} />
    </Pressable>;
}

export function Field({
  label, value, onChange, p, placeholder = '', keyboardType = 'default', multiline = false, maxLength = 120,
  icon, hideLabel = false,
}: {
  label: string; value: string; onChange: (text: string) => void; p: Palette;
  placeholder?: string; keyboardType?: 'default'|'decimal-pad'|'numeric'; multiline?: boolean; maxLength?: number;
  /** Leading symbol inside the field, e.g. `search`. */
  icon?: IconName;
  /** Hide the visible label when the icon and placeholder already say it (search). Screen readers still get it. */
  hideLabel?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return <View style={{ gap: 8 }}>
    {hideLabel ? null : <Text style={{ color: p.ink, fontSize: 15, fontWeight: '700' }}>{label}</Text>}
    <View style={{ flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center', gap: 10,
      backgroundColor: p.surface, borderColor: focused ? p.accent : p.border, borderWidth: focused ? 2 : 1, borderRadius: 12,
      paddingHorizontal: focused ? 14 : 15 }}>
      {icon ? <Icon name={icon} size={19} color={p.muted} style={multiline ? { marginTop: 15 } : undefined} /> : null}
      <TextInput
        accessibilityLabel={label} value={value} onChangeText={onChange} placeholder={placeholder}
        placeholderTextColor={p.muted} keyboardType={keyboardType} maxLength={maxLength}
        multiline={multiline} textAlignVertical={multiline ? 'top' : 'center'}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        style={{ flex: 1, color: p.ink, minHeight: multiline ? 92 : 50, fontSize: 17, paddingVertical: 12 }} />
    </View>
  </View>;
}

export function DateField({ label, day, onChange, p }: { label: string; day: string; onChange: (day: string) => void; p: Palette }) {
  const [open, setOpen] = useState(false);
  return <View style={{ gap: 8 }}>
    <Text style={{ color: p.ink, fontSize: 15, fontWeight: '700' }}>{label}</Text>
    <Tap p={p} icon="calendar" label={niceDay(day)} accessibilityLabel={label + ', ' + niceDay(day)} accessibilityHint="Opens the date picker" onPress={() => setOpen((x) => !x)} kind="quiet" />
    {open ? <>
      <DateTimePicker
        mode="date" value={asLocalDate(day)} display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        onChange={(_event, date) => {
          if (Platform.OS === 'android') setOpen(false);
          if (date) onChange(dayKey(date));
        }}
      />
      {Platform.OS === 'ios' ? <Tap p={p} label="Done" kind="quiet" onPress={() => setOpen(false)} /> : null}
    </> : null}
  </View>;
}

export function TimeField({ label, time, onChange, p }: { label: string; time: string; onChange: (time: string) => void; p: Palette }) {
  const [open, setOpen] = useState(false);
  return <View style={{ gap: 8 }}>
    <Text style={{ color: p.ink, fontSize: 15, fontWeight: '700' }}>{label}</Text>
    <Tap p={p} icon="clock" label={time} accessibilityLabel={label + ', ' + time} accessibilityHint="Opens the time picker" kind="quiet" onPress={() => setOpen((x) => !x)} />
    {open ? <>
      <DateTimePicker mode="time" is24Hour value={timeAsDate(time)} display={Platform.OS === 'ios' ? 'spinner' : 'default'}
        onChange={(_event, selected) => {
          if (Platform.OS === 'android') setOpen(false);
          if (selected) onChange(timeString(selected));
        }} />
      {Platform.OS === 'ios' ? <Tap p={p} label="Done" kind="quiet" onPress={() => setOpen(false)} /> : null}
    </> : null}
  </View>;
}

export function SectionTitle({ p, children }: { p: Palette; children: string }) {
  return <Text accessibilityRole="header" style={{ fontSize: 19, fontWeight: '800', letterSpacing: -0.3, color: p.ink }}>{children}</Text>;
}

export function ErrorLine({ error, p }: { error: string | null; p: Palette }) {
  return error ? <View accessibilityRole="alert" accessible accessibilityLabel={error} style={{
    flexDirection: 'row', gap: 10, alignItems: 'flex-start',
    borderColor: dangerColor(p), borderWidth: 1, padding: 12, borderRadius: 12, backgroundColor: p.surface,
  }}>
    <Icon name="warning" size={19} color={p.ink} />
    <Text style={{ flex: 1, color: p.ink, lineHeight: 22 }}>{error}</Text>
  </View> : null;
}

export function BrandHeading({ p, theme, subtitle }: { p: Palette; theme: BrandTheme; subtitle?: string }) {
  return <View style={{ gap: 8 }}>
    <Text style={{ fontSize: 11, letterSpacing: 1.5, fontWeight: '800', color: p.accent }}>{theme.copy.eyebrow}</Text>
    <Text accessibilityRole="header" style={{
      fontSize: theme.typography.headlineSize, lineHeight: theme.typography.headlineSize * 1.15, fontWeight: theme.typography.weight,
      letterSpacing: theme.typography.tracking, color: p.ink,
      fontFamily: theme.typography.family === 'serif' ? (Platform.OS === 'ios' ? 'Georgia' : 'serif') : undefined,
    }}>{theme.copy.headline}</Text>
    <Text style={{ fontSize: Math.max(16, theme.typography.bodySize), lineHeight: 25, color: p.muted }}>{subtitle ?? theme.copy.body}</Text>
  </View>;
}

export const uiStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 },
  cards: { gap: 12 },
});
