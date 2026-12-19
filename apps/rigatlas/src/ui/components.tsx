import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, drumDigits, fromDateKey, GRID_COLUMNS, type Meter } from '../domain/rig';
import type { DueStatus } from '../domain/due';
import { spokenText } from '../domain/spoken';
import { hapticSelection } from './haptics';
import { fonts, MAX_CONTENT_WIDTH, METER_ICON, MIN_TARGET, space, STATUS_ICON, STATUS_WORD, statusColor, useAtlasTheme } from './theme';

function ScreenFooter({ footer }: { footer: ReactNode }) {
  const { p } = useAtlasTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, backgroundColor: p.canvas, borderTopColor: p.grid }]}>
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
  const { p } = useAtlasTheme();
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
        contentContainerStyle={{ ...styles.scroll, paddingBottom: (footer ? 120 : 40) + insets.bottom }}
      />
      {footer ? <ScreenFooter footer={footer} /> : null}
    </View>
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useAtlasTheme();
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

/**
 * Atlas page heading: a framed map panel with grid-column letters along the top edge,
 * pale map-grid lines behind the title, and a page/kicker reference in mono.
 */
export function AtlasHeader({ kicker, title, note, right, icon }: { kicker: string; title: string; note?: string; right?: ReactNode; icon?: IconName }) {
  const { p } = useAtlasTheme();
  return (
    <View style={styles.header}>
      <View style={styles.edge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {GRID_COLUMNS.split('').map((c) => <Text key={c} style={[styles.edgeText, { color: p.muted }]}>{c}</Text>)}
      </View>
      <View style={[styles.mapFrame, { borderColor: p.ink, backgroundColor: p.paper }]}>
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {[1, 2, 3].map((i) => (
            <View key={`v${i}`} style={[styles.gridV, { left: `${i * 25}%`, backgroundColor: p.grid }]} />
          ))}
          <View style={[styles.gridH, { top: '50%', backgroundColor: p.grid }]} />
        </View>
        <View style={styles.headerRow}>
          {icon ? (
            <View style={[styles.headerGlyph, { backgroundColor: p.accent, borderColor: p.paper }]}>
              <Icon name={icon} size={28} color={p.onAccent} weight="semibold" />
            </View>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={[styles.kicker, { color: p.accent }]}>{kicker}</Text>
            <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
          </View>
          {right}
        </View>
        {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      </View>
      <View style={[styles.routeLine, { backgroundColor: p.shieldBand }]} />
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useAtlasTheme();
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionLeft}>
        <View style={[styles.sectionBar, { backgroundColor: p.accent }]} />
        <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children.toUpperCase()}</Text>
      </View>
      {right}
    </View>
  );
}

/** Map-legend route tag: a rounded plate with an underline key. Generic shape, not a government road-sign mark. Decorative; meaning is in nearby text. */
export function RouteShield({ code, size = 48 }: { code: string; size?: number }) {
  const { p } = useAtlasTheme();
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.shield, { width: size, height: size, borderRadius: size * 0.22, backgroundColor: p.accent, borderColor: p.paper }]}
    >
      <Text numberOfLines={1} style={[styles.shieldText, { color: p.onAccent, fontSize: size * (code.length > 3 ? 0.24 : 0.3) }]}>{code}</Text>
      <View style={[styles.shieldKey, { backgroundColor: p.onAccent, width: size * 0.4 }]} />
    </View>
  );
}

/** Road-sign plate stating the status in words. */
export function StatusSign({ status }: { status: DueStatus }) {
  const { p } = useAtlasTheme();
  const c = statusColor(p, status);
  return (
    <View style={[styles.sign, { borderColor: c }]}>
      <Icon name={STATUS_ICON[status]} size={13} color={c} weight="bold" />
      <Text style={[styles.signText, { color: c }]}>{STATUS_WORD[status]}</Text>
    </View>
  );
}

export interface IndexRowProps {
  gridRef: string;
  code: string;
  title: string;
  kicker: string;
  kindIcon?: IconName;
  status: DueStatus;
  headline: string;
  onPress: () => void;
}

/** One line of the atlas index: grid reference, route shield, name and the first-due interval. */
export function IndexRow({ gridRef, code, title, kicker, kindIcon, status, headline, onPress }: IndexRowProps) {
  const { p } = useAtlasTheme();
  const c = statusColor(p, status);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenText(`${title}, ${kicker}, grid ${gridRef}. ${STATUS_WORD[status].toLowerCase()}. ${headline}`)}
      accessibilityHint="Opens the component's service history"
      onPress={onPress}
      style={({ pressed }) => [styles.indexRow, { backgroundColor: pressed ? p.statusTint : p.paper, borderColor: p.rule }]}
    >
      <View style={[styles.gridCell, { borderColor: p.grid }]}>
        <Text style={[styles.gridText, { color: p.ink }]}>{gridRef}</Text>
      </View>
      <RouteShield code={code} size={40} />
      <View style={styles.indexBody}>
        <View style={styles.kickerRow}>
          {kindIcon ? <Icon name={kindIcon} size={14} color={p.accent} weight="semibold" /> : null}
          <Text style={[styles.indexKicker, { color: p.muted }]}>{kicker.toUpperCase()}</Text>
        </View>
        <Text style={[styles.indexTitle, { color: p.ink }]}>{title}</Text>
        <Text style={[styles.indexLine, { color: c }]}>{headline}</Text>
        <View style={styles.indexSign}><StatusSign status={status} /></View>
      </View>
      <View style={styles.disclosure}>
        <Icon name="chevronRight" size={18} color={p.muted} weight="semibold" />
      </View>
    </Pressable>
  );
}

/** Odometer-style meter card. The whole card is one button that opens the meter log. */
export function MeterCard({ meter, label, value, unit, note, onPress }: {
  meter: Meter; label: string; value: number | null; unit: string; note: string; onPress: () => void;
}) {
  const { p } = useAtlasTheme();
  const digits = drumDigits(value, 6);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spokenText(`${label}: ${value === null ? 'no reading yet' : `${value} ${unit}`}. ${note}`)}
      accessibilityHint="Opens the meter log to add a reading"
      onPress={onPress}
      style={({ pressed }) => [styles.meter, { backgroundColor: p.paper, borderColor: p.rule, opacity: pressed ? 0.85 : 1 }]}
    >
      <View style={styles.meterTop}>
        <View style={styles.kickerRow}>
          <Icon name={METER_ICON[meter]} size={16} color={p.accent} weight="semibold" />
          <Text style={[styles.meterLabel, { color: p.muted }]}>{label.toUpperCase()}</Text>
        </View>
        <Icon name="edit" size={18} color={p.accent} weight="semibold" />
      </View>
      <View style={styles.drumRow}>
        <View style={[styles.drumWindow, { backgroundColor: p.drum }]}>
          {digits.map((d, i) => (
            <Text key={i} style={[styles.drumDigit, { color: p.drumText, borderColor: p.ink }]}>{d}</Text>
          ))}
        </View>
        <Text style={[styles.drumUnit, { color: p.ink }]}>{unit}</Text>
      </View>
      <Text style={[styles.meterNote, { color: p.muted }]}>{note}</Text>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint, icon, accessibilityLabel }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
  icon?: IconName; accessibilityLabel?: string;
}) {
  const { p } = useAtlasTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.overdue : p.accent;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.overdue : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}
    >
      {icon ? <Icon name={icon} size={19} color={fg} weight="semibold" /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Icon-only plate for universal actions. `label` is the spoken name. */
export function IconButton({ icon, label, onPress, tone = 'accent', disabled = false }: {
  icon: IconName; label: string; onPress: () => void; tone?: 'accent' | 'ink' | 'danger'; disabled?: boolean;
}) {
  const { p } = useAtlasTheme();
  const fg = tone === 'danger' ? p.overdue : tone === 'ink' ? p.ink : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { borderColor: fg, backgroundColor: pressed ? p.statusTint : p.paper, opacity: disabled ? 0.45 : 1 }]}
    >
      <Icon name={icon} size={22} color={fg} weight="semibold" />
    </Pressable>
  );
}

/** Domain symbol in a tinted circle, one short line, then the primary action (children). */
export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  const { p } = useAtlasTheme();
  return (
    <View style={[styles.empty, { borderColor: p.grid }]}>
      <View style={[styles.emptyCircle, { backgroundColor: p.statusTint }]}>
        <Icon name={icon} size={36} color={p.accent} weight="regular" />
      </View>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>{title}</Text>
      {children}
    </View>
  );
}

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useAtlasTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.paper, borderColor: error ? p.overdue : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.overdue }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Choice<T extends string>({ label, options, value, onChange, labels, disabled = false, help }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; disabled?: boolean; help?: string;
}) {
  const { p } = useAtlasTheme();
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
              accessibilityState={{ checked: on, disabled }}
              disabled={disabled}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o);
              }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.paper, opacity: disabled && !on ? 0.5 : 1 }]}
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

export function DateField({ label, value, onChange, optional = false }: {
  label: string; value: string | null; onChange: (v: string | null) => void; optional?: boolean;
}) {
  const { p, dark } = useAtlasTheme();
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
          style={[styles.input, styles.dateButton, { backgroundColor: p.paper, borderColor: p.rule }]}
        >
          <Icon name="calendar" size={20} color={p.accent} weight="semibold" />
          <Text style={[styles.dateText, { color: value ? p.ink : p.muted }]}>{value ?? 'Choose a date'}</Text>
        </Pressable>
        {optional && value ? (
          <IconButton icon="close" label={`Clear ${label}`} tone="ink" onPress={() => onChange(null)} />
        ) : null}
      </View>
      {open ? (
        <DateTimePicker
          value={current}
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
  const { p } = useAtlasTheme();
  const c = tone === 'error' ? p.overdue : p.ink;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderColor: c, backgroundColor: p.statusTint }]}>
      <Icon name={tone === 'error' ? 'overdue' : 'info'} size={20} color={c} weight="semibold" />
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? <IconButton icon="close" label="Dismiss message" tone={tone === 'error' ? 'danger' : 'ink'} onPress={onDismiss} /> : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useAtlasTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({ label, onPress, a11yLabel }: { label: string; onPress: () => void; a11yLabel?: string }) {
  const { p } = useAtlasTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11yLabel ?? label} onPress={onPress} style={styles.headerLink}>
      <Text style={[styles.headerLinkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: MAX_CONTENT_WIDTH, alignSelf: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  header: { marginBottom: space.xl },
  edge: { flexDirection: 'row', paddingHorizontal: 2, marginBottom: 2 },
  edgeText: { flex: 1, textAlign: 'center', fontFamily: fonts.mono, fontSize: 11 },
  mapFrame: { borderWidth: 2, padding: space.l, overflow: 'hidden' },
  gridV: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth },
  gridH: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m },
  kicker: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1.4, marginBottom: space.xs },
  title: { fontFamily: fonts.display, fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: 0.3 },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, marginTop: space.s },
  routeLine: { height: 4, marginTop: 3 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.xl, marginBottom: space.s, minHeight: MIN_TARGET },
  sectionLeft: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1 },
  sectionBar: { width: 14, height: 4 },
  section: { fontFamily: fonts.display, fontSize: 15, fontWeight: '700', letterSpacing: 1.6 },
  shield: { borderWidth: 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  shieldKey: { height: 2, borderRadius: 1, marginTop: 2, opacity: 0.8 },
  shieldText: { fontFamily: fonts.display, fontWeight: '700' },
  sign: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 2, borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2, alignSelf: 'flex-start' },
  signText: { fontFamily: fonts.display, fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  indexRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space.m, borderWidth: 1, borderRadius: 2, padding: space.m, marginBottom: -1, minHeight: MIN_TARGET + 24 },
  gridCell: { width: 40, height: 40, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  gridText: { fontFamily: fonts.mono, fontSize: 15, fontWeight: '700' },
  indexBody: { flex: 1 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  disclosure: { alignSelf: 'center' },
  headerGlyph: { width: 52, height: 52, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: MIN_TARGET + 4, height: MIN_TARGET + 4, borderWidth: 2, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 2, borderStyle: 'dashed', padding: space.xl, marginBottom: space.l, alignItems: 'center', gap: space.m },
  emptyCircle: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: fonts.display, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  indexKicker: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.1 },
  indexTitle: { fontFamily: fonts.display, fontSize: 19, lineHeight: 24, fontWeight: '700', marginTop: 2 },
  indexLine: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20, fontWeight: '600', marginTop: 2 },
  indexSign: { marginTop: space.s },
  meter: { flex: 1, minWidth: 220, borderWidth: 1, borderRadius: 10, padding: space.m, minHeight: MIN_TARGET },
  meterTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  meterLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2 },
  meterAction: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
  drumRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.s, marginTop: space.s },
  drumWindow: { flexDirection: 'row', borderRadius: 4, padding: 3, gap: 2 },
  drumDigit: { fontFamily: fonts.mono, fontSize: 24, fontWeight: '700', minWidth: 20, textAlign: 'center', borderLeftWidth: StyleSheet.hairlineWidth },
  drumUnit: { fontFamily: fonts.mono, fontSize: 14, fontWeight: '700', paddingBottom: 4 },
  meterNote: { fontFamily: fonts.body, fontSize: 13, marginTop: space.s },
  button: { minHeight: MIN_TARGET + 6, borderRadius: 10, borderWidth: 2, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: 8, paddingHorizontal: space.m, fontSize: 17 },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.l, borderWidth: 1.5, borderRadius: MIN_TARGET / 2 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateText: { fontFamily: fonts.mono, fontSize: 17 },
  clear: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  banner: { borderWidth: 1.5, borderRadius: 8, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
  headerLink: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  headerLinkText: { fontFamily: fonts.body, fontSize: 16, fontWeight: '700' },
});
