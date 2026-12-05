import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dateKey, fromDateKey } from '../domain';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, soundingText, space, useChartTheme } from './theme';

export const CONTENT_MAX_WIDTH = 720;

function ScreenFooter({ footer }: { footer: ReactNode }) {
  const { p } = useChartTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, backgroundColor: p.canvas, borderTopColor: p.ink }]}>
      <View style={styles.column}>{footer}</View>
    </View>
  );
}

export interface ListScreenProps<T> {
  /** Content above the list: header, summary boxes, section label. */
  header: ReactNode;
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T, index: number) => ReactNode;
  /** Content after the last row (totals, notes). */
  after?: ReactNode;
  footer?: ReactNode;
}

/**
 * Same page chrome as Screen, but rows are recycled by FlashList so long, unbounded
 * histories stay smooth. Use it for lists that grow with use; keep Screen for short pages.
 */
export function ListScreen<T>({ header, data, keyExtractor, renderItem, after, footer }: ListScreenProps<T>) {
  const { p } = useChartTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList
        data={data}
        keyExtractor={keyExtractor}
        renderItem={({ item, index }) => <View style={styles.column}>{renderItem(item, index)}</View>}
        ListHeaderComponent={<View style={styles.column}>{header}</View>}
        ListFooterComponent={after ? <View style={styles.column}>{after}</View> : null}
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ ...styles.scroll, paddingBottom: (footer ? 124 : 40) + insets.bottom }}
      />
      {footer ? <ScreenFooter footer={footer} /> : null}
    </View>
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useChartTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingBottom: (footer ? 124 : 40) + insets.bottom }]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? <ScreenFooter footer={footer} /> : null}
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useChartTheme();
  return (
    <View style={styles.sectionRow}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children.toUpperCase()}</Text>
      {right}
    </View>
  );
}

export interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'quiet' | 'danger';
  disabled?: boolean;
  hint?: string;
  compact?: boolean;
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint, compact = false }: ButtonProps) {
  const { p } = useChartTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.overdue : p.accent;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.overdue : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        compact ? styles.buttonCompact : null,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.75 : 1 },
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** A small text action for headers and rows, still a full-size touch target. */
export function TextAction({ label, onPress, a11yLabel, hint }: { label: string; onPress: () => void; a11yLabel?: string; hint?: string }) {
  const { p } = useChartTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11yLabel ?? label} accessibilityHint={hint} onPress={onPress} style={styles.textAction} hitSlop={4}>
      <Text style={[styles.textActionLabel, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useChartTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.paper, borderColor: error ? p.overdue : p.ink }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.overdue }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>;
}) {
  const { p } = useChartTheme();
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
              accessibilityState={{ checked: on }}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o);
              }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.paper }]}
            >
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function DateField({ label, value, onChange, optional = false, maximumDate }: {
  label: string; value: string | null; onChange: (v: string | null) => void; optional?: boolean; maximumDate?: Date;
}) {
  const { p, dark } = useChartTheme();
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
          style={[styles.input, styles.dateButton, { backgroundColor: p.paper, borderColor: p.ink }]}
        >
          <Text style={[styles.dateText, { color: value ? p.ink : p.muted }]}>{value ?? 'Choose a date'}</Text>
        </Pressable>
        {optional && value ? <TextAction label="Clear" a11yLabel={`Clear ${label}`} onPress={() => onChange(null)} /> : null}
      </View>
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
  const { p } = useChartTheme();
  const c = tone === 'error' ? p.overdue : p.ink;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderLeftColor: c, backgroundColor: p.depth }]}>
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? <TextAction label="Dismiss" a11yLabel="Dismiss message" onPress={onDismiss} /> : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useChartTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: CONTENT_MAX_WIDTH, alignSelf: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: 2 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.xl, marginBottom: space.s, gap: space.s },
  section: { fontFamily: fonts.title, fontSize: 14, fontWeight: '700', letterSpacing: 2, flexShrink: 1 },
  button: { minHeight: MIN_TARGET + 6, borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonCompact: { minHeight: MIN_TARGET, marginTop: 0, paddingHorizontal: space.m },
  buttonText: { fontFamily: fonts.title, fontSize: 17, fontWeight: '700', letterSpacing: 0.5 },
  textAction: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  textActionLabel: { fontSize: 16, fontWeight: '600' },
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderBottomWidth: 2, paddingHorizontal: space.m, fontSize: 17 },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontSize: 14, lineHeight: 19, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1 },
  chipText: { fontSize: 15, fontWeight: '600' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateButton: { flex: 1, justifyContent: 'center' },
  dateText: { ...soundingText, fontSize: 18 },
  banner: { borderLeftWidth: 4, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontSize: 15, lineHeight: 21 },
  body: { fontSize: 16, lineHeight: 23, marginBottom: space.s },
});
