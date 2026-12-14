import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo, Animated, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type AccessibilityActionEvent, type TextInputProps,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey, type FeedStatus } from '../domain/roster';
import { hapticSelection } from './haptics';
import { FEED_WORD, feedColor, fonts, MAX_WIDTH, MIN_TARGET, space, useReducedMotion, useScaleTheme } from './theme';

function ScreenFooter({ footer }: { footer: ReactNode }) {
  const { p } = useScaleTheme();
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
  overlay?: ReactNode;
}

/**
 * Same page chrome as Screen, but rows are recycled by FlashList so long, unbounded
 * histories stay smooth. Use it for lists that grow with use; keep Screen for short pages.
 */
export function ListScreen<T>({ header, data, keyExtractor, renderItem, after, footer, overlay }: ListScreenProps<T>) {
  const { p } = useScaleTheme();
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
        contentContainerStyle={{ ...styles.scroll, paddingBottom: (footer ? 132 : 48) + insets.bottom }}
      />
      {overlay}
      {footer ? <ScreenFooter footer={footer} /> : null}
    </View>
  );
}

export function Screen({ children, footer, overlay }: { children: ReactNode; footer?: ReactNode; overlay?: ReactNode }) {
  const { p } = useScaleTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingBottom: (footer ? 132 : 48) + insets.bottom }]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {overlay}
      {footer ? <ScreenFooter footer={footer} /> : null}
    </View>
  );
}

/** Page heading: a lamp-amber bar, caps kicker, slab title. */
export function LampHeader({ kicker, title, note, right, icon }: { kicker: string; title: string; note?: string; right?: ReactNode; icon?: IconName }) {
  const { p } = useScaleTheme();
  return (
    <View style={styles.header}>
      <View style={styles.lampRow}>
        <View style={[styles.lampBar, { backgroundColor: p.lamp }]} />
        {icon ? (
          <View style={[styles.lampDisc, { backgroundColor: p.band }]}>
            <Icon name={icon} size={20} color={p.onBand} />
          </View>
        ) : null}
      </View>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.kicker, { color: p.accent }]}>{kicker.toUpperCase()}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, right, icon }: { children: string; right?: ReactNode; icon?: IconName }) {
  const { p } = useScaleTheme();
  return (
    <View style={styles.sectionRow}>
      <View style={styles.sectionTitle}>
        {icon ? <Icon name={icon} size={15} color={p.accent} weight="semibold" /> : null}
        <Text accessibilityRole="header" style={[styles.section, { color: p.muted }]}>{children.toUpperCase()}</Text>
      </View>
      {right}
    </View>
  );
}

const FEED_ICON: Readonly<Record<FeedStatus, IconName>> = {
  overdue: 'overdue', today: 'soon', upcoming: 'todo', unlogged: 'info', 'no-interval': 'info',
};

/** Status word with a leading symbol so it never depends on colour alone. */
export function FeedTag({ status }: { status: FeedStatus }) {
  const { p } = useScaleTheme();
  const c = feedColor(p, status);
  return (
    <View style={styles.tag}>
      <Icon name={FEED_ICON[status]} size={13} color={c} weight="bold" />
      <Text style={[styles.tagText, { color: c }]}>{FEED_WORD[status]}</Text>
    </View>
  );
}

/** Enclosure label strip: punched tag hole, caps label code, decorative lamp dot. */
export function LabelStrip({ code, right }: { code: string; right?: string }) {
  const { p } = useScaleTheme();
  return (
    <View style={[styles.band, { backgroundColor: p.band }]}>
      <View style={[styles.hole, { backgroundColor: p.canvas }]} />
      <Icon name="animal" size={14} color={p.bandMuted} />
      <Text numberOfLines={1} style={[styles.bandCode, { color: p.bandMuted }]}>{code.toUpperCase()}</Text>
      {right ? <Text style={[styles.bandRight, { color: p.onBand }]}>{right}</Text> : null}
      <View style={[styles.lampDot, { backgroundColor: p.lamp }]} />
    </View>
  );
}

export interface QuickActionSpec {
  readonly key: string;
  readonly label: string;
  readonly icon: IconName;
  readonly a11y: string;
  readonly onPress: () => void;
}

export interface AnimalTileProps {
  name: string;
  code: string;
  subtitle: string;
  status: FeedStatus;
  mealFigure: string;
  mealCaption: string;
  /** Full spoken sentence for the meal figure, e.g. "6 days since last meal". */
  mealA11y: string;
  feedLine: string;
  extra: string | null;
  actions: readonly QuickActionSpec[];
  disabled: boolean;
  onOpen: () => void;
}

/** A roster tile: label strip, stats, and a thumb-height quick-log bar along the bottom. */
export function AnimalTile(props: AnimalTileProps) {
  const { p } = useScaleTheme();
  const c = feedColor(p, props.status);
  return (
    <View style={[styles.tile, { backgroundColor: p.tile, borderColor: p.rule }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${props.name}${props.subtitle ? `, ${props.subtitle}` : ''}. ${FEED_WORD[props.status].toLowerCase()}. ${props.mealA11y}. ${props.feedLine}.${props.extra ? ` ${props.extra}.` : ''}`}
        accessibilityHint="Opens the care log. Actions log fed, refused, shed or weight."
        accessibilityActions={[{ name: 'activate' }, ...props.actions.map((a) => ({ name: a.key, label: a.a11y }))]}
        onAccessibilityAction={(e: AccessibilityActionEvent) => {
          const name = e.nativeEvent.actionName;
          if (name === 'activate') {
            props.onOpen();
            return;
          }
          if (props.disabled) return;
          props.actions.find((a) => a.key === name)?.onPress();
        }}
        onPress={props.onOpen}
        style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}
      >
        <LabelStrip code={props.code} />
        <View style={styles.tileBody}>
          <View style={styles.nameRow}>
            <Text style={[styles.tileName, { color: p.ink }]}>{props.name}</Text>
            <Icon name="chevronRight" size={18} color={p.muted} weight="semibold" />
          </View>
          {props.subtitle ? <Text style={[styles.tileSub, { color: p.muted }]}>{props.subtitle}</Text> : null}
          <View style={styles.statRow}>
            <View style={styles.statMeal}>
              <Text style={[styles.statFigure, { color: p.ink }]}>{props.mealFigure}</Text>
              <Text style={[styles.statCaption, { color: p.muted }]}>{props.mealCaption}</Text>
            </View>
            <View style={[styles.statFeed, { borderLeftColor: p.rule }]}>
              <FeedTag status={props.status} />
              <Text style={[styles.feedLine, { color: c }]}>{props.feedLine}</Text>
            </View>
          </View>
          {props.extra ? <Text style={[styles.extra, { color: p.muted }]}>{props.extra}</Text> : null}
        </View>
      </Pressable>
      <View style={[styles.quickBar, { backgroundColor: p.tint, borderTopColor: p.rule }]}>
        {props.actions.map((a, i) => (
          <Pressable
            key={a.key}
            accessibilityRole="button"
            accessibilityLabel={a.a11y}
            accessibilityState={{ disabled: props.disabled }}
            disabled={props.disabled}
            onPress={a.onPress}
            style={({ pressed }) => [
              styles.quick,
              { borderLeftColor: p.rule, borderLeftWidth: i === 0 ? 0 : StyleSheet.hairlineWidth, backgroundColor: pressed ? p.rule : 'transparent' },
            ]}
          >
            <Icon name={a.icon} size={22} color={p.accent} weight="semibold" />
            <Text style={[styles.quickText, { color: p.accent }]}>{a.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint, icon, accessibilityLabel }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
  /** Native symbol left of the label, in the label's colour. */
  icon?: IconName;
  /** Full spoken name when the visible label is shortened. */
  accessibilityLabel?: string;
}) {
  const { p } = useScaleTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.overdue : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.overdue : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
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

/** Round, label-tag icon button (48pt): tile fill with a hairline rule; `bare` drops both for native headers. */
export function IconButton({ icon, label, onPress, hint, disabled = false, tone = 'accent', bare = false }: {
  icon: IconName; label: string; onPress: () => void; hint?: string; disabled?: boolean; tone?: 'accent' | 'danger'; bare?: boolean;
}) {
  const { p } = useScaleTheme();
  const color = tone === 'danger' ? p.overdue : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        bare ? null : { backgroundColor: p.tile, borderColor: p.rule, borderWidth: 1 },
        { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 },
      ]}
    >
      <Icon name={icon} size={22} color={color} weight="semibold" />
    </Pressable>
  );
}

/** Dashed enclosure-card empty state: a deep-green symbol disc like the label strip, one line, then the action. */
export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  const { p } = useScaleTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.tile }]}>
      <View style={[styles.emptyDisc, { backgroundColor: p.band }]}>
        <Icon name={icon} size={34} color={p.onBand} />
      </View>
      <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>{title}</Text>
      {children}
    </View>
  );
}

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useScaleTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.tile, borderColor: error ? p.overdue : p.rule }, input.multiline ? styles.multiline : null]}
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
  const { p } = useScaleTheme();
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
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.tile }]}
            >
              {on ? <Icon name="save" size={14} color={p.onAccent} weight="bold" /> : null}
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function DateField({ label, value, onChange, optional = false }: {
  label: string; value: string | null; onChange: (v: string | null) => void; optional?: boolean;
}) {
  const { p, dark } = useScaleTheme();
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
          style={[styles.input, styles.dateButton, { backgroundColor: p.tile, borderColor: p.rule }]}
        >
          <Icon name="calendar" size={20} color={p.accent} weight="semibold" />
          <Text style={[styles.dateText, { color: value ? p.ink : p.muted }]}>{value ?? 'Choose date'}</Text>
        </Pressable>
        {optional && value ? <IconButton icon="close" label={`Clear ${label}`} onPress={() => onChange(null)} /> : null}
      </View>
      {open ? (
        <DateTimePicker
          value={current}
          mode="date"
          maximumDate={new Date()}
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
  const { p } = useScaleTheme();
  const c = tone === 'error' ? p.overdue : p.ink;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderColor: c, backgroundColor: p.tint }]}>
      <Icon name={tone === 'error' ? 'overdue' : 'info'} size={20} color={c} />
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? <IconButton icon="close" bare label="Dismiss message" onPress={onDismiss} /> : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useScaleTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export const UNDO_MS = 6000;

/**
 * Undo snackbar for one-tap quick logs. Slides up unless Reduce Motion is on, announces itself to
 * screen readers, and dismisses after UNDO_MS. A new `token` restarts it for the next log.
 */
export function UndoSnackbar({ token, message, onUndo, onTimeout }: {
  token: string; message: string; onUndo: () => void; onTimeout: () => void;
}) {
  const { p } = useScaleTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const enter = useRef(new Animated.Value(0)).current;
  const timeoutRef = useRef(onTimeout);
  timeoutRef.current = onTimeout;

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(`${message}. Undo available.`);
    if (reduced) enter.setValue(1);
    else {
      enter.setValue(0);
      Animated.timing(enter, { toValue: 1, duration: 180, useNativeDriver: true }).start();
    }
    const t = setTimeout(() => timeoutRef.current(), UNDO_MS);
    return () => clearTimeout(t);
  }, [token, message, reduced, enter]);

  const translateY = enter.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  return (
    <Animated.View
      accessibilityLiveRegion="polite"
      style={[styles.snackWrap, { bottom: insets.bottom + 96, opacity: enter, transform: [{ translateY }] }]}
    >
      <View style={[styles.snack, { backgroundColor: p.snack }]}>
        <Text style={[styles.snackText, { color: p.onSnack }]}>{message}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={`Undo: ${message}`} onPress={onUndo} style={styles.snackButton}>
          <Icon name="undo" size={18} color={p.snackAction} weight="semibold" />
          <Text style={[styles.snackAction, { color: p.snackAction }]}>UNDO</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingTop: space.l },
  column: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  header: { marginBottom: space.xl },
  lampRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.m },
  lampBar: { width: 56, height: 6, borderRadius: 3 },
  lampDisc: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  kicker: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 2, fontWeight: '600', marginBottom: space.xs },
  title: { fontFamily: fonts.display, fontSize: 36, lineHeight: 42, fontWeight: '700' },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginTop: space.s },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.xl, marginBottom: space.s },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  section: { fontFamily: fonts.label, fontSize: 13, letterSpacing: 2, fontWeight: '600' },
  tag: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4 },
  tagText: { fontFamily: fonts.label, fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  band: { flexDirection: 'row', alignItems: 'center', minHeight: 34, paddingHorizontal: space.m, gap: space.s },
  hole: { width: 10, height: 10, borderRadius: 5 },
  bandCode: { flex: 1, fontFamily: fonts.label, fontSize: 12, fontWeight: '700', letterSpacing: 1.8 },
  bandRight: { fontFamily: fonts.label, fontSize: 12, letterSpacing: 1.2 },
  lampDot: { width: 8, height: 8, borderRadius: 4 },
  tile: { borderWidth: 1, borderRadius: 14, marginBottom: space.l, overflow: 'hidden' },
  tileBody: { paddingHorizontal: space.l, paddingTop: space.m, paddingBottom: space.l },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s },
  tileName: { flexShrink: 1, fontFamily: fonts.display, fontSize: 28, lineHeight: 34, fontWeight: '700' },
  tileSub: { fontFamily: fonts.body, fontSize: 15, lineHeight: 20 },
  statRow: { flexDirection: 'row', marginTop: space.m, gap: space.m },
  statMeal: { minWidth: 92 },
  statFigure: { fontFamily: fonts.display, fontSize: 34, lineHeight: 38, fontWeight: '700', fontVariant: ['tabular-nums'] },
  statCaption: { fontFamily: fonts.body, fontSize: 13, lineHeight: 17 },
  statFeed: { flex: 1, borderLeftWidth: StyleSheet.hairlineWidth, paddingLeft: space.m, justifyContent: 'center', gap: 2 },
  feedLine: { fontFamily: fonts.body, fontSize: 16, lineHeight: 21, fontWeight: '600' },
  extra: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, marginTop: space.s },
  quickBar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  quick: { flex: 1, minHeight: MIN_TARGET + 20, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: space.xs, paddingVertical: space.xs },
  quickText: { fontFamily: fonts.label, fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  button: { minHeight: MIN_TARGET + 8, borderRadius: 26, borderWidth: 1.5, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: 10, paddingHorizontal: space.m, fontSize: 17, fontFamily: fonts.body },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, flexDirection: 'row', alignItems: 'center', gap: space.xs, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 22 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  dateButton: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s },
  iconButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, padding: space.xl, marginBottom: space.l, alignItems: 'center', gap: space.m },
  emptyDisc: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { fontFamily: fonts.display, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  dateText: { fontFamily: fonts.body, fontSize: 17, fontVariant: ['tabular-nums'] },
  clear: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  banner: { borderWidth: 1, borderRadius: 10, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
  snackWrap: { position: 'absolute', left: 18, right: 18, alignItems: 'center' },
  snack: { width: '100%', maxWidth: MAX_WIDTH, borderRadius: 12, flexDirection: 'row', alignItems: 'center', paddingLeft: space.l, gap: space.s },
  snackText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 20, fontWeight: '600', paddingVertical: space.m },
  snackButton: { minHeight: MIN_TARGET + 4, minWidth: 72, flexDirection: 'row', gap: space.xs, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l },
  snackAction: { fontFamily: fonts.label, fontSize: 14, fontWeight: '700', letterSpacing: 1.5 },
});
