import { useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey, type DateKey, type DueStatus } from '../domain/property';
import { spokenDate } from '../domain/display';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, STATUS_ICON, space, STATUS_WORD, statusColor, useAcreTheme } from './theme';

function ScreenFooter({ footer }: { footer: ReactNode }) {
  const { p } = useAcreTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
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
  const { p } = useAcreTheme();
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
  const { p } = useAcreTheme();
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

/** Survey-notebook heading: mono plot reference, serif title, ruled underline. */
export function SurveyHeader({ plot, title, note, right, icon }: { plot: string; title: string; note?: string; right?: ReactNode; icon?: IconName }) {
  const { p } = useAcreTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        {icon ? (
          <View style={[styles.glyph, { borderColor: p.ink, backgroundColor: p.paper }]}>
            <Icon name={icon} size={26} color={p.accent} weight="regular" />
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text style={[styles.plot, { color: p.accent }]}>{plot}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      <View style={[styles.rule, { backgroundColor: p.ink }]} />
      <View style={[styles.ruleThin, { backgroundColor: p.rule }]} />
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useAcreTheme();
  return (
    <View style={styles.sectionRow}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.muted }]}>{children.toUpperCase()}</Text>
      {right}
    </View>
  );
}

export function StatusStamp({ status }: { status: DueStatus }) {
  const { p } = useAcreTheme();
  const c = statusColor(p, status);
  return (
    <View style={[styles.stamp, { borderColor: c }]}>
      <Icon name={STATUS_ICON[status]} size={13} color={c} weight="bold" />
      <Text style={[styles.stampText, { color: c }]}>{STATUS_WORD[status]}</Text>
    </View>
  );
}

export interface ServiceCardProps {
  title: string;
  kicker: string;
  kindIcon?: IconName;
  status: DueStatus;
  dueLine: string;
  dueDate: string | null;
  detail: string;
  /** Elapsed share (0–1) of the interval since the last service; drawn only when known. */
  progress?: number | null;
  onPress: () => void;
}

/** A dated service card with a status rail; the whole card is one accessible button. */
export function ServiceCard({ title, kicker, kindIcon, status, dueLine, dueDate, detail, progress = null, onPress }: ServiceCardProps) {
  const { p } = useAcreTheme();
  const c = statusColor(p, status);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${kicker}. ${dueLine}${dueDate ? `, ${spokenDate(dueDate)}` : ''}. ${detail}`}
      accessibilityHint="Opens the service history"
      onPress={onPress}
      style={({ pressed }) => [styles.card, { backgroundColor: p.paper, borderColor: p.rule, transform: [{ scale: pressed ? 0.985 : 1 }] }]}
    >
      <View style={[styles.rail, { backgroundColor: c }]} />
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <View style={styles.kickerRow}>
            {kindIcon ? <Icon name={kindIcon} size={16} color={p.accent} weight="semibold" /> : null}
            <Text style={[styles.kicker, { color: p.muted }]}>{kicker.toUpperCase()}</Text>
          </View>
          <StatusStamp status={status} />
        </View>
        <Text style={[styles.cardTitle, { color: p.ink }]}>{title}</Text>
        <View style={styles.cardDue}>
          <Text style={[styles.dueDate, { color: c }]}>{dueDate ?? '—'}</Text>
          <Text style={[styles.dueLine, { color: c }]}>{dueLine}</Text>
        </View>
        {progress !== null ? (
          <View style={[styles.cardTrack, { backgroundColor: p.rule }]} importantForAccessibility="no" accessibilityElementsHidden>
            <View style={[styles.cardFill, { backgroundColor: c, width: `${Math.round(progress * 100)}%` }]} />
          </View>
        ) : null}
        <Text style={[styles.detail, { color: p.muted }]}>{detail}</Text>
      </View>
      <View style={styles.disclosure}>
        <Icon name="chevronRight" size={18} color={p.muted} weight="semibold" />
      </View>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint, icon, accessibilityLabel }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
  icon?: IconName; accessibilityLabel?: string;
}) {
  const { p } = useAcreTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.overdue : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.overdue : p.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.78 : 1 }]}
    >
      {icon ? <Icon name={icon} size={19} color={fg} weight="semibold" /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Icon-only square control for universal actions. `label` is the spoken name. */
export function IconButton({ icon, label, onPress, tone = 'accent', disabled = false }: {
  icon: IconName; label: string; onPress: () => void; tone?: 'accent' | 'ink' | 'danger'; disabled?: boolean;
}) {
  const { p } = useAcreTheme();
  const fg = tone === 'danger' ? p.overdue : tone === 'ink' ? p.ink : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { borderColor: p.rule, backgroundColor: pressed ? p.statusTint : p.paper, opacity: disabled ? 0.45 : 1 }]}
    >
      <Icon name={icon} size={22} color={fg} weight="semibold" />
    </Pressable>
  );
}

/** Symbol in a tinted circle, one short line, then the primary action (passed as children). */
export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  const { p } = useAcreTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule }]}>
      <View style={[styles.emptyCircle, { backgroundColor: p.statusTint }]}>
        <Icon name={icon} size={34} color={p.accent} weight="light" />
      </View>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>{title}</Text>
      {children}
    </View>
  );
}

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useAcreTheme();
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

export function Choice<T extends string>({ label, options, value, onChange, labels }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>;
}) {
  const { p } = useAcreTheme();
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

/** Outlined one-tap suggestions (e.g. recent contractors). Renders nothing when there are none. */
export function SuggestionChips({ label, suggestions, onPick }: {
  label: string; suggestions: readonly string[]; onPick: (value: string) => void;
}) {
  const { p } = useAcreTheme();
  if (suggestions.length === 0) return null;
  return (
    <View style={styles.chips}>
      {suggestions.map((name) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${name}`}
          onPress={() => onPick(name)}
          style={({ pressed }) => [styles.chip, styles.suggestion, { borderColor: p.rule, backgroundColor: pressed ? p.statusTint : p.paper }]}
        >
          <Icon name="person" size={16} color={p.accent} weight="semibold" />
          <Text style={[styles.chipText, { color: p.ink }]}>{name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function DateField({ label, value, onChange, optional = false, maximumDate }: {
  label: string; value: string | null; onChange: (v: string | null) => void; optional?: boolean;
  /** Latest selectable date. Omit for no limit. */
  maximumDate?: DateKey | null;
}) {
  const { p, dark } = useAcreTheme();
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
          accessibilityLabel={`${label}: ${value ? spokenDate(value) : 'not set'}`}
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
          maximumDate={maximumDate ? fromDateKey(maximumDate) : undefined}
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
  const { p } = useAcreTheme();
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
  const { p } = useAcreTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  plot: { fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1.2, marginBottom: space.xs },
  title: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 40, fontWeight: '700' },
  note: { fontSize: 16, lineHeight: 22, marginTop: space.s },
  rule: { height: 2, marginTop: space.l },
  ruleThin: { height: StyleSheet.hairlineWidth, marginTop: 3 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.xl, marginBottom: space.s },
  section: { fontFamily: fonts.mono, fontSize: 13, letterSpacing: 1.4 },
  stamp: { flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderRadius: 3, paddingHorizontal: 6, paddingVertical: 2, transform: [{ rotate: '-2deg' }] },
  stampText: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  card: { flexDirection: 'row', borderWidth: 1, borderRadius: 4, marginBottom: space.m, overflow: 'hidden', minHeight: MIN_TARGET },
  rail: { width: 6 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  disclosure: { justifyContent: 'center', paddingRight: space.m },
  glyph: { width: 52, height: 52, borderWidth: 1.5, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  iconButton: { width: MIN_TARGET + 4, height: MIN_TARGET + 4, borderWidth: 1, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 4, padding: space.xl, marginBottom: space.l, alignItems: 'center', gap: space.m },
  emptyCircle: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: fonts.serif, fontSize: 22, fontWeight: '700', textAlign: 'center' },
  cardBody: { flex: 1, padding: space.l },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.s },
  kicker: { fontFamily: fonts.mono, fontSize: 12, letterSpacing: 1.2, flexShrink: 1 },
  cardTitle: { fontFamily: fonts.serif, fontSize: 22, lineHeight: 28, fontWeight: '700', marginTop: space.s },
  cardDue: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: space.s, marginTop: space.s },
  dueDate: { fontFamily: fonts.mono, fontSize: 18, fontWeight: '700' },
  dueLine: { fontSize: 15, fontWeight: '600' },
  cardTrack: { height: 4, marginTop: space.s, overflow: 'hidden' },
  cardFill: { height: 4 },
  detail: { fontSize: 15, lineHeight: 21, marginTop: space.xs },
  button: { minHeight: MIN_TARGET + 6, borderRadius: 4, borderWidth: 1.5, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontSize: 17, fontWeight: '700' },
  field: { marginBottom: space.l },
  label: { fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: 4, paddingHorizontal: space.m, fontSize: 17 },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontSize: 14, lineHeight: 19, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 4 },
  chipText: { fontSize: 15, fontWeight: '600' },
  suggestion: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateText: { fontFamily: fonts.mono, fontSize: 17 },
  clear: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  banner: { borderWidth: 1, borderRadius: 4, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontSize: 15, lineHeight: 21 },
  body: { fontSize: 16, lineHeight: 23, marginBottom: space.s },
});
