import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dateKey, fromDateKey, type CycleStatus } from '../domain/certs';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, space, STATUS_WORD, statusColor, tabular, useOakTheme } from './theme';

function ScreenFooter({ footer }: { footer: ReactNode }) {
  const { p } = useOakTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
      <View style={styles.column}>{footer}</View>
    </View>
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useOakTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingBottom: (footer ? 120 : 40) + insets.bottom }]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? <ScreenFooter footer={footer} /> : null}
    </View>
  );
}

/** A ruler of fine graduations: the instrument-panel signature under every heading. */
export function Graduations() {
  const { p } = useOakTheme();
  return (
    <View style={styles.graduations} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: 41 }, (_, i) => (
        <View key={i} style={{ width: 1, height: i % 10 === 0 ? 10 : i % 5 === 0 ? 7 : 4, backgroundColor: i % 10 === 0 ? p.ink : p.rule }} />
      ))}
    </View>
  );
}

/** Panel heading: condensed reference line, heavy title, graduated rule. */
export function PanelHeader({ reference, title, note, right }: { reference: string; title: string; note?: string; right?: ReactNode }) {
  const { p } = useOakTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.reference, tabular, { color: p.signal }]}>{reference}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      <Graduations />
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useOakTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.ink }]}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children.toUpperCase()}</Text>
      {right}
    </View>
  );
}

/** Status in words with a solid indicator bar; colour is never the only signal. */
export function StatusTag({ status }: { status: CycleStatus }) {
  const { p } = useOakTheme();
  const c = statusColor(p, status);
  return (
    <View style={[styles.tag, { borderColor: c }]}>
      <View style={[styles.tagBar, { backgroundColor: c }]} />
      <Text style={[styles.tagText, { color: c }]}>{STATUS_WORD[status]}</Text>
    </View>
  );
}

const TICKS = 60;

export interface GaugeProps {
  size: number;
  /** 0–1 share of required credits logged, or null when there is no target. */
  creditFraction: number | null;
  /** 0–1 share of the cycle elapsed. */
  timeFraction: number;
  status: CycleStatus;
  center: string;
  centerLabel: string;
  /** Full text equivalent read by screen readers instead of the drawing. */
  description: string;
}

/**
 * Cycle dial: 60 graduations fill clockwise with logged credits; a long ink needle marks how much of the
 * cycle has elapsed, so "credits ahead of / behind time" is visible at a glance. Built from Views only.
 */
export function CycleGauge({ size, creditFraction, timeFraction, status, center, centerLabel, description }: GaugeProps) {
  const { p } = useOakTheme();
  const c = statusColor(p, status);
  const filled = creditFraction === null ? 0 : Math.round(Math.min(1, Math.max(0, creditFraction)) * TICKS);
  const tickLen = Math.max(8, Math.round(size * 0.09));
  const radius = size / 2 - tickLen / 2 - 6;
  const needle = Math.min(TICKS - 1, Math.max(0, Math.round(timeFraction * TICKS)));
  const pct = creditFraction === null ? null : Math.round(creditFraction * 100);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={description}
      accessibilityValue={pct === null ? { text: description } : { min: 0, max: 100, now: pct, text: description }}
      style={{ width: size, height: size }}
    >
      {Array.from({ length: TICKS }, (_, i) => {
        const on = i < filled;
        const major = i % 5 === 0;
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: size / 2 - (major ? 1.5 : 1),
              top: size / 2 - tickLen / 2,
              width: major ? 3 : 2,
              height: major ? tickLen : tickLen * 0.7,
              borderRadius: 1,
              backgroundColor: on ? c : p.track,
              transform: [{ rotate: `${(i * 360) / TICKS}deg` }, { translateY: -radius }],
            }}
          />
        );
      })}
      <View
        style={{
          position: 'absolute',
          left: size / 2 - 1.5,
          top: size / 2 - (tickLen + 10) / 2,
          width: 3,
          height: tickLen + 10,
          backgroundColor: p.ink,
          transform: [{ rotate: `${(needle * 360) / TICKS}deg` }, { translateY: -radius - 2 }],
        }}
      />
      <View style={[StyleSheet.absoluteFill, styles.gaugeCenter]}>
        <Text style={[styles.gaugeValue, tabular, { color: p.ink, fontSize: Math.round(size * 0.2) }]} numberOfLines={1} adjustsFontSizeToFit>
          {center}
        </Text>
        <Text style={[styles.gaugeLabel, { color: p.muted }]}>{centerLabel}</Text>
      </View>
    </View>
  );
}

/** A single labelled figure in a recessed well. */
export function Readout({ label, value, unit, color }: { label: string; value: string; unit?: string; color?: string }) {
  const { p } = useOakTheme();
  return (
    <View style={[styles.readout, { backgroundColor: p.well }]} accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`}>
      <Text style={[styles.readoutLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
      <Text style={[styles.readoutValue, tabular, { color: color ?? p.ink }]} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      {unit ? <Text style={[styles.readoutUnit, { color: p.muted }]}>{unit}</Text> : null}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
}) {
  const { p } = useOakTheme();
  const bg = kind === 'primary' ? p.signal : 'transparent';
  const fg = kind === 'primary' ? p.onSignal : kind === 'danger' ? p.ended : p.ink;
  const border = kind === 'primary' ? p.signal : kind === 'danger' ? p.ended : p.rule;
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
  const { p } = useOakTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.ended : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.ended }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, help }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string;
}) {
  const { p } = useOakTheme();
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
              style={[styles.chip, { borderColor: on ? p.signal : p.rule, backgroundColor: on ? p.signal : p.panel }]}
            >
              <Text style={[styles.chipText, { color: on ? p.onSignal : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function DateField({ label, value, onChange, optional = false, help, maximumDate }: {
  label: string; value: string | null; onChange: (v: string | null) => void; optional?: boolean; help?: string; maximumDate?: Date;
}) {
  const { p, dark } = useOakTheme();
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
            <Text style={[styles.chipText, { color: p.signal }]}>Clear</Text>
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
          accentColor={p.signal}
          maximumDate={maximumDate}
          onChange={handle}
        />
      ) : null}
    </View>
  );
}

export function Banner({ text, tone = 'info', onDismiss }: { text: string; tone?: 'info' | 'error'; onDismiss?: () => void }) {
  const { p } = useOakTheme();
  const c = tone === 'error' ? p.ended : p.ink;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderLeftColor: tone === 'error' ? p.ended : p.signal, backgroundColor: p.well }]}>
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={onDismiss} style={styles.clear}>
          <Text style={[styles.chipText, { color: c }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useOakTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  const { p } = useOakTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={styles.headerLink}>
      <Text style={[styles.headerLinkText, { color: p.signal }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  reference: { fontFamily: fonts.display, fontSize: 14, fontWeight: '600', letterSpacing: 1.6, marginBottom: space.xs },
  title: { fontFamily: fonts.body, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.5 },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginTop: space.s },
  graduations: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: space.l, height: 10 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.xxl, marginBottom: space.m, paddingBottom: space.xs, borderBottomWidth: 2 },
  section: { fontFamily: fonts.display, fontSize: 15, fontWeight: '700', letterSpacing: 1.6 },
  tag: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 2, overflow: 'hidden', alignSelf: 'flex-start' },
  tagBar: { width: 5, alignSelf: 'stretch' },
  tagText: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 1.2, paddingHorizontal: 7, paddingVertical: 3 },
  gaugeCenter: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: '22%' },
  gaugeValue: { fontFamily: fonts.figure, fontWeight: '700' },
  gaugeLabel: { fontFamily: fonts.display, fontSize: 11, fontWeight: '600', letterSpacing: 1.4, marginTop: -2 },
  readout: { flex: 1, minWidth: 96, borderRadius: 3, paddingVertical: space.s, paddingHorizontal: space.m },
  readoutLabel: { fontFamily: fonts.display, fontSize: 12, fontWeight: '600', letterSpacing: 1.2 },
  readoutValue: { fontFamily: fonts.figure, fontSize: 24, fontWeight: '700', marginTop: 2 },
  readoutUnit: { fontFamily: fonts.body, fontSize: 13 },
  button: { minHeight: MIN_TARGET + 6, borderRadius: 3, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: 3, paddingHorizontal: space.m, fontSize: 17, fontFamily: fonts.body },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 3 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateButton: { flex: 1, justifyContent: 'center' },
  dateText: { fontFamily: fonts.figure, fontSize: 17 },
  clear: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  banner: { borderLeftWidth: 4, borderRadius: 2, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
  headerLink: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  headerLinkText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
});
