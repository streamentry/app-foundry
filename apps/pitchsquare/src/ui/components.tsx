import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from './useKeyboardVisible';
import { dateKey, fromDateKey } from '../domain/dates';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, RADIUS, space, tabular, usePitchTheme } from './theme';
import { KeyboardFill } from './KeyboardFill';

export function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = usePitchTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  return (
    <View style={[styles.footer, inFlow && styles.footerFlow, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
      <View style={styles.column}>{footer}</View>
    </View>
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = usePitchTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingBottom: footer ? space.l : 40 + insets.bottom }]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? <ScreenFooter footer={footer} inFlow /> : null}
    </KeyboardFill>
  );
}

/** A double rule: the takeoff-sheet mark above totals and under page headings. */
export function DoubleRule() {
  const { p } = usePitchTheme();
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={{ height: 1.5, backgroundColor: p.ink }} />
      <View style={{ height: 3 }} />
      <View style={{ height: 1.5, backgroundColor: p.ink }} />
    </View>
  );
}

export function PanelHeader({ title, note, right }: { title: string; note?: string; right?: ReactNode }) {
  const { p } = usePitchTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      <View style={{ marginTop: space.m }}><DoubleRule /></View>
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = usePitchTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.rule }]}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children}</Text>
      {right}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
}) {
  const { p } = usePitchTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.warn : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.warn : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = usePitchTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.warn : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.warn }]}>{`Check this: ${error}`}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string;
}) {
  const { p } = usePitchTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o === value;
          return (
            <Pressable
              key={o}
              accessibilityRole="radio"
              accessibilityLabel={labels[o]}
              accessibilityState={{ checked: on }}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o);
              }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}
            >
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** Two-way switch between sections: segmented control on iOS, underlined tabs on Android. */
export function Segmented<T extends string>({ options, value, onChange, labels }: {
  options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>;
}) {
  const { p } = usePitchTheme();
  const ios = Platform.OS === 'ios';
  return (
    <View accessibilityRole="tablist" style={[styles.segmented, ios ? { backgroundColor: p.well, borderRadius: RADIUS + 2, padding: 2 } : { borderBottomWidth: 1, borderBottomColor: p.rule }]}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable
            key={o}
            accessibilityRole="tab"
            accessibilityLabel={labels[o]}
            accessibilityState={{ selected: on }}
            onPress={() => {
              if (!on) hapticSelection();
              onChange(o);
            }}
            style={[styles.segment, ios
              ? { borderRadius: RADIUS, backgroundColor: on ? p.panel : 'transparent' }
              : { borderBottomWidth: 3, borderBottomColor: on ? p.accent : 'transparent' }]}
          >
            <Text style={[styles.segmentText, { color: on ? p.ink : p.muted, fontWeight: on ? '700' : '500' }]}>{labels[o]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const { p, dark } = usePitchTheme();
  const [open, setOpen] = useState(false);
  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && picked) onChange(dateKey(picked));
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        accessibilityHint="Opens a date picker"
        onPress={() => setOpen((v) => !v)}
        style={[styles.input, styles.dateButton, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Text style={[styles.dateText, tabular, { color: p.ink }]}>{value}</Text>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={fromDateKey(value)}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          accentColor={p.accent}
          onChange={handle}
        />
      ) : null}
    </View>
  );
}

export function Banner({ text, tone = 'info', onDismiss }: { text: string; tone?: 'info' | 'error'; onDismiss?: () => void }) {
  const { p } = usePitchTheme();
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderLeftColor: tone === 'error' ? p.warn : p.accent, backgroundColor: p.well }]}>
      <Text style={[styles.bannerText, { color: tone === 'error' ? p.warn : p.ink }]}>{tone === 'error' ? `Problem: ${text}` : text}</Text>
      {onDismiss ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={onDismiss} style={styles.clear}>
          <Text style={[styles.chipText, { color: p.ink }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = usePitchTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  const { p } = usePitchTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={styles.headerLink}>
      <Text style={[styles.headerLinkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  footerFlow: { position: 'relative' },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.m },
  title: { flex: 1, fontFamily: fonts.display, fontSize: 32, lineHeight: 38, fontWeight: '700' },
  note: { fontSize: 16, lineHeight: 23, marginTop: space.s },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.xxl, marginBottom: space.m, paddingBottom: space.xs, borderBottomWidth: 1 },
  section: { fontFamily: fonts.display, fontSize: 19, fontWeight: '700' },
  button: { minHeight: MIN_TARGET + 6, borderRadius: RADIUS, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: RADIUS, paddingHorizontal: space.m, fontSize: 17 },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: RADIUS },
  chipText: { fontSize: 15, fontWeight: '600' },
  segmented: { flexDirection: 'row', marginBottom: space.l },
  segment: { flex: 1, minHeight: MIN_TARGET, alignItems: 'center', justifyContent: 'center' },
  segmentText: { fontSize: 16 },
  dateButton: { justifyContent: 'center' },
  dateText: { fontSize: 17 },
  clear: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  banner: { borderStartWidth: 4, borderRadius: 2, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontSize: 15, lineHeight: 21 },
  body: { fontSize: 16, lineHeight: 23, marginBottom: space.s },
  headerLink: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  headerLinkText: { fontSize: 17, fontWeight: '600' },
});
