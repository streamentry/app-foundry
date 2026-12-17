import { useState, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { dateKey, fromDateKey } from '../domain/index.ts';
import { hapticSelection } from './haptics';
import { KeyboardFill } from './KeyboardFill';
import { useKeyboardVisible } from './useKeyboardVisible';
import { CONTENT_MAX, fonts, MIN_TARGET, space, tabular, useWalkTheme } from './theme';

export function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useWalkTheme();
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
  const { p } = useWalkTheme();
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

/** Page heading: a small reference line over a serif title, with an optional icon tile and trailing actions. */
export function PageHeader({
  reference,
  title,
  icon,
  right,
}: {
  reference: string;
  title: string;
  icon?: IconName;
  right?: ReactNode;
}) {
  const { p } = useWalkTheme();
  return (
    <View style={styles.header}>
      {icon ? (
        <View style={[styles.headerTile, { backgroundColor: p.well }]}>
          <Icon name={icon} size={26} color={p.accent} />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text style={[styles.reference, tabular, { color: p.accent }]}>{reference}</Text>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function SectionLabel({
  children,
  right,
  icon,
}: {
  children: string;
  right?: ReactNode;
  icon?: IconName;
}) {
  const { p } = useWalkTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.rule }]}>
      <View style={styles.sectionTitle}>
        {icon ? <Icon name={icon} size={16} color={p.accent} weight="semibold" /> : null}
        <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>
          {children}
        </Text>
      </View>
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
  icon,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'quiet' | 'danger';
  disabled?: boolean;
  hint?: string;
  icon?: IconName;
  accessibilityLabel?: string;
}) {
  const { p } = useWalkTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.over : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.over : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      {icon ? <Icon name={icon} size={19} color={fg} weight="semibold" /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** A 48pt icon key for universal actions. `label` is spoken; there is no visible text. */
export function IconButton({
  icon,
  label,
  onPress,
  hint,
  disabled = false,
  tone = 'accent',
  well = true,
  selected = false,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  hint?: string;
  disabled?: boolean;
  tone?: 'accent' | 'danger' | 'muted';
  well?: boolean;
  selected?: boolean;
}) {
  const { p } = useWalkTheme();
  const color = selected
    ? p.onAccent
    : tone === 'danger'
      ? p.over
      : tone === 'muted'
        ? p.muted
        : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        {
          backgroundColor: selected ? p.accent : well ? (pressed ? p.rule : p.well) : 'transparent',
          opacity: disabled ? 0.35 : pressed && !well && !selected ? 0.6 : 1,
        },
      ]}
    >
      <Icon name={icon} size={22} color={color} weight="semibold" />
    </Pressable>
  );
}

/** A symbol disc, one short line, then the action the caller passes as children. */
export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
}) {
  const { p } = useWalkTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <View style={[styles.emptyDisc, { backgroundColor: p.well }]}>
        <Icon name={icon} size={34} color={p.accent} />
      </View>
      <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Field({
  label,
  help,
  error,
  icon,
  ...input
}: TextInputProps & { label: string; help?: string; error?: string | null; icon?: IconName }) {
  const { p } = useWalkTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          { backgroundColor: p.panel, borderColor: error ? p.over : p.rule },
          input.multiline ? styles.multilineRow : null,
        ]}
      >
        {icon ? (
          <Icon
            name={icon}
            size={20}
            color={p.muted}
            style={input.multiline ? styles.multilineIcon : undefined}
          />
        ) : null}
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={help}
          placeholderTextColor={p.muted}
          style={[styles.input, { color: p.ink }, input.multiline ? styles.multiline : null]}
          {...input}
        />
      </View>
      {error ? (
        <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.over }]}>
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
  icons,
  help,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels: Readonly<Record<T, string>>;
  icons?: Readonly<Record<T, IconName>>;
  help?: string;
}) {
  const { p } = useWalkTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o === value;
          const fg = on ? p.onAccent : p.ink;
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
              {icons ? <Icon name={icons[o]} size={17} color={fg} /> : null}
              <Text style={[styles.chipText, { color: fg }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

export function Toggle({
  label,
  value,
  onChange,
  help,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  help?: string;
}) {
  const { p } = useWalkTheme();
  return (
    <View style={[styles.field, styles.toggleRow]}>
      <View style={styles.flex}>
        <Text style={[styles.label, styles.noMargin, { color: p.ink }]}>{label}</Text>
        {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
      </View>
      <Switch
        accessibilityRole="switch"
        accessibilityLabel={label}
        value={value}
        onValueChange={(v) => {
          hapticSelection();
          onChange(v);
        }}
        trackColor={{ false: p.rule, true: p.accent }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={p.rule}
      />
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
  const { p, dark } = useWalkTheme();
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
        style={[styles.inputRow, { backgroundColor: p.panel, borderColor: p.rule }]}
      >
        <Icon name="calendar" size={20} color={p.accent} weight="semibold" />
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
  const { p } = useWalkTheme();
  const c = tone === 'error' ? p.over : p.accent;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { borderStartColor: c, backgroundColor: p.well }]}
    >
      <Icon name={tone === 'error' ? 'overdue' : 'info'} size={20} color={c} />
      <Text style={[styles.bannerText, { color: p.ink }]}>{text}</Text>
      {onDismiss ? (
        <IconButton
          icon="close"
          well={false}
          tone="muted"
          label="Dismiss message"
          onPress={onDismiss}
        />
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useWalkTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  noMargin: { marginBottom: 0 },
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
  header: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.xl },
  headerTile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reference: {
    fontFamily: fonts.label,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1.2,
    marginBottom: space.xs,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space.xxl,
    marginBottom: space.m,
    paddingBottom: space.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1 },
  section: { fontFamily: fonts.serif, fontSize: 19, fontWeight: '700' },
  button: {
    minHeight: MIN_TARGET + 6,
    borderRadius: 14,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: space.s,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
    marginTop: space.s,
  },
  buttonText: { fontFamily: fonts.label, fontSize: 17, fontWeight: '700' },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    borderWidth: 1,
    borderRadius: 16,
    padding: space.xl,
    marginBottom: space.l,
    gap: space.m,
    alignItems: 'center',
  },
  emptyDisc: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: fonts.serif,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700',
    textAlign: 'center',
  },
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.label, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  inputRow: {
    minHeight: MIN_TARGET + 4,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: space.m,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  multilineRow: { alignItems: 'flex-start' },
  multilineIcon: { marginTop: space.m },
  input: { flex: 1, minHeight: MIN_TARGET, fontSize: 17, fontFamily: fonts.body },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: {
    minHeight: MIN_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.m,
    borderWidth: 1,
    borderRadius: 12,
  },
  chipText: { fontFamily: fonts.label, fontSize: 15, fontWeight: '600' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  dateText: { fontFamily: fonts.body, fontSize: 17 },
  banner: {
    borderStartWidth: 4,
    borderRadius: 8,
    padding: space.m,
    marginBottom: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
});
