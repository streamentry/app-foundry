import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from './useKeyboardVisible';
import { dateKey, fromDateKey, STATUS_WORD, type DueStatus } from '../domain';
import { MIN_TARGET, radius, space, statusColor, tabular, useTailTheme } from './theme';
import { KeyboardFill } from './KeyboardFill';

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useTailTheme();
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
      {footer ? <ScreenFooter inFlow>{footer}</ScreenFooter> : null}
    </KeyboardFill>
  );
}

export function ScreenFooter({ children, inFlow = false }: { children: ReactNode; inFlow?: boolean }) {
  const { p } = useTailTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  return (
    <View style={[styles.footer, inFlow && styles.footerFlow, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
      <View style={styles.column}>{children}</View>
    </View>
  );
}

/** Title block: a small caps reference line, a heavy title and a fine logbook rule. */
export function PageHeader({ reference, title, note, right }: { reference: string; title: string; note?: string; right?: ReactNode }) {
  const { p } = useTailTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[styles.reference, tabular, { color: p.accent }]}>{reference}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      <View style={[styles.rule, { backgroundColor: p.ink }]} />
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useTailTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.ink }]}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children.toUpperCase()}</Text>
      {right}
    </View>
  );
}

/** Status written in words with a solid bar; colour is never the only signal. */
export function StatusTag({ status }: { status: DueStatus }) {
  const { p } = useTailTheme();
  const c = statusColor(p, status);
  return (
    <View style={[styles.tag, { borderColor: c }]}>
      <View style={[styles.tagBar, { backgroundColor: c }]} />
      <Text style={[styles.tagText, { color: c }]}>{STATUS_WORD[status]}</Text>
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
}) {
  const { p } = useTailTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.overdue : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.overdue : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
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
  const { p } = useTailTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.overdue : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.overdue }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function DateField({ label, value, onChange, optional = false, help, maximumDate }: {
  label: string; value: string | null; onChange: (v: string | null) => void; optional?: boolean; help?: string; maximumDate?: Date;
}) {
  const { p, dark } = useTailTheme();
  const [open, setOpen] = useState(false);
  const current = value ? fromDateKey(value) : new Date();
  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && picked) onChange(dateKey(picked));
  };
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.dateRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${value ?? 'not set'}`}
          accessibilityHint="Opens a date picker"
          onPress={() => setOpen((v) => !v)}
          style={[styles.input, styles.dateButton, { backgroundColor: p.panel, borderColor: p.rule }]}
        >
          <Text style={[styles.dateText, tabular, { color: value ? p.ink : p.muted }]}>{value ?? 'Choose a date'}</Text>
        </Pressable>
        {optional && value ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} onPress={() => onChange(null)} style={styles.clear}>
            <Text style={[styles.linkText, { color: p.accent }]}>Clear</Text>
          </Pressable>
        ) : null}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
      {open ? (
        <DateTimePicker
          value={current}
          mode="date"
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          accentColor={p.accent}
          maximumDate={maximumDate}
          onChange={handle}
        />
      ) : null}
    </View>
  );
}

export function Banner({ text, tone = 'info', onDismiss }: { text: string; tone?: 'info' | 'error'; onDismiss?: () => void }) {
  const { p } = useTailTheme();
  const c = tone === 'error' ? p.overdue : p.ink;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderLeftColor: tone === 'error' ? p.overdue : p.accent, backgroundColor: p.well }]}>
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={onDismiss} style={styles.clear}>
          <Text style={[styles.linkText, { color: c }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useTailTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  const { p } = useTailTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={styles.headerLink}>
      <Text style={[styles.linkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

/** A full-width status panel used when a record is missing or removed. */
export function Missing({ text, onClose }: { text: string; onClose: () => void }) {
  return (
    <Screen>
      <Body>{text}</Body>
      <Button kind="quiet" label="Close" onPress={onClose} />
    </Screen>
  );
}

export const formStyles = StyleSheet.create({
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  help: { fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: radius },
  chipText: { fontSize: 15, fontWeight: '600' },
});

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  footerFlow: { position: 'relative' },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  headerText: { flex: 1 },
  reference: { fontSize: 13, letterSpacing: 1.6, marginBottom: space.xs },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.5 },
  note: { fontSize: 16, lineHeight: 23, marginTop: space.s },
  rule: { height: 2, marginTop: space.l },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.xxl, marginBottom: space.m, paddingBottom: space.xs, borderBottomWidth: 2 },
  section: { fontSize: 14, fontWeight: '700', letterSpacing: 1.6 },
  tag: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 4, overflow: 'hidden', alignSelf: 'flex-start' },
  tagBar: { width: 5, alignSelf: 'stretch' },
  tagText: { fontSize: 13, fontWeight: '700', letterSpacing: 1.1, paddingHorizontal: 7, paddingVertical: 3 },
  button: { minHeight: MIN_TARGET + 6, borderRadius: radius, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: radius, paddingHorizontal: space.m, fontSize: 17 },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontSize: 14, lineHeight: 20, marginTop: space.xs },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateButton: { flex: 1, justifyContent: 'center' },
  dateText: { fontSize: 17 },
  clear: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  linkText: { fontSize: 16, fontWeight: '600' },
  banner: { borderLeftWidth: 4, borderRadius: 4, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontSize: 15, lineHeight: 21 },
  body: { fontSize: 16, lineHeight: 23, marginBottom: space.s },
  headerLink: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
});
