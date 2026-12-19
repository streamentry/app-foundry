import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from './useKeyboardVisible';
import { dateKey, fromDateKey } from '../domain/index.ts';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, space, tabular, useSlipTheme } from './theme';
import { KeyboardFill } from './KeyboardFill';

export const CONTENT_MAX = 720;

export function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useSlipTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  return (
    <View
      style={[
        styles.footer,
        inFlow && styles.footerFlow,
        {
          paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m,
          backgroundColor: p.canvas,
          borderTopColor: p.rule,
        },
      ]}
    >
      <View style={styles.column}>{footer}</View>
    </View>
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useSlipTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scroll,
          { paddingBottom: footer ? space.l : 40 + insets.bottom },
        ]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? <ScreenFooter footer={footer} inFlow /> : null}
    </KeyboardFill>
  );
}

/** Page heading: a small typewriter reference line over a heavy title. */
export function PageHeader({
  reference,
  title,
  note,
  right,
}: {
  reference: string;
  title: string;
  note?: string;
  right?: ReactNode;
}) {
  const { p } = useSlipTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          <Text style={[styles.reference, tabular, { color: p.accent }]}>{reference}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>
            {title}
          </Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useSlipTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.ink }]}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>
        {children.toUpperCase()}
      </Text>
      {right}
    </View>
  );
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled = false,
  hint,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'quiet' | 'danger';
  disabled?: boolean;
  hint?: string;
}) {
  const { p } = useSlipTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.rejected : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.rejected : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  label,
  help,
  error,
  ...input
}: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useSlipTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[
          styles.input,
          { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.rejected : p.rule },
          input.multiline ? styles.multiline : null,
        ]}
        {...input}
      />
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.rejected }]}>
          {error}
        </Text>
      ) : help ? (
        <Text style={[styles.help, { color: p.muted }]}>{help}</Text>
      ) : null}
    </View>
  );
}

export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  labels,
  help,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels: Readonly<Record<T, string>>;
  help?: string;
}) {
  const { p } = useSlipTheme();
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
              style={[
                styles.chip,
                { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel },
              ]}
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

export function DateField({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  help?: string;
}) {
  const { p, dark } = useSlipTheme();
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
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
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

export function Banner({
  text,
  tone = 'info',
  onDismiss,
}: {
  text: string;
  tone?: 'info' | 'error';
  onDismiss?: () => void;
}) {
  const { p } = useSlipTheme();
  const c = tone === 'error' ? p.rejected : p.ink;
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { borderStartColor: tone === 'error' ? p.rejected : p.accent, backgroundColor: p.well },
      ]}
    >
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss message"
          onPress={onDismiss}
          style={styles.clear}
        >
          <Text style={[styles.chipText, { color: c }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useSlipTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({
  label,
  onPress,
  accessibilityLabel,
  active = false,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  active?: boolean;
}) {
  const { p } = useSlipTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.headerLink,
        active ? { borderBottomWidth: 2, borderBottomColor: p.accent } : null,
      ]}
    >
      <Text style={[styles.headerLinkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' },
  footer: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: space.m,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerFlow: { position: 'relative' },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  reference: {
    fontFamily: fonts.mono,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: space.xs,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginTop: space.s },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: space.xxl,
    marginBottom: space.m,
    paddingBottom: space.xs,
    borderBottomWidth: 2,
  },
  section: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '700', letterSpacing: 1.4 },
  button: {
    minHeight: MIN_TARGET + 6,
    borderRadius: 2,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
    marginTop: space.s,
  },
  buttonText: { fontFamily: fonts.heading, fontSize: 17, fontWeight: '700' },
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: {
    minHeight: MIN_TARGET + 4,
    borderWidth: 1,
    borderRadius: 2,
    paddingHorizontal: space.m,
    fontSize: 17,
    fontFamily: fonts.body,
  },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: {
    minHeight: MIN_TARGET,
    justifyContent: 'center',
    paddingHorizontal: space.m,
    borderWidth: 1,
    borderRadius: 2,
  },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  dateButton: { justifyContent: 'center' },
  dateText: { fontFamily: fonts.mono, fontSize: 17 },
  clear: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.s,
  },
  banner: {
    borderStartWidth: 4,
    borderRadius: 2,
    padding: space.m,
    marginBottom: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
  headerLink: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  headerLinkText: { fontFamily: fonts.heading, fontSize: 17, fontWeight: '600' },
});
