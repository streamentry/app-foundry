import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { KeyboardFill } from './KeyboardFill';
import { MIN_TARGET, microLabel, RADIUS, space, tabular, useCabTheme } from './theme';
import { useKeyboardVisible } from './useKeyboardVisible';

export interface ScreenProps {
  readonly children: ReactNode;
  /** A pinned bar below the scrolling content. It stays above the keyboard. */
  readonly footer?: ReactNode;
  /** Draws the footer with a hard 1pt top rule and the panel colour, as the quote's total bar does. */
  readonly footerPanel?: boolean;
}

export function Screen({ children, footer, footerPanel = false }: ScreenProps) {
  const { p } = useCabTheme();
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardVisible();
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <KeyboardFill>
        <ScrollView
          style={styles.fill}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: footer ? space.l : insets.bottom + space.xxl },
          ]}
        >
          <View style={styles.column}>{children}</View>
        </ScrollView>
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                paddingBottom: keyboard ? space.m : insets.bottom + space.m,
                backgroundColor: footerPanel ? p.panel : p.canvas,
                borderTopColor: footerPanel ? p.ink : p.rule,
              },
            ]}
          >
            <View style={styles.column}>{footer}</View>
          </View>
        ) : null}
      </KeyboardFill>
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
  const { p } = useCabTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.rule }]}>
      <View style={styles.sectionTitle}>
        {icon ? <Icon name={icon} size={16} color={p.accent} weight="semibold" /> : null}
        <Text
          accessibilityRole="header"
          style={[microLabel, styles.sectionText, { color: p.muted }]}
        >
          {children}
        </Text>
      </View>
      {right}
    </View>
  );
}

export interface ButtonProps {
  readonly label: string;
  readonly onPress: () => void;
  readonly kind?: 'primary' | 'quiet' | 'danger';
  readonly disabled?: boolean;
  readonly hint?: string;
  readonly icon?: IconName;
  /** Full spoken name when the visible label is shortened. */
  readonly accessibilityLabel?: string;
}

export function Button({
  label,
  onPress,
  kind = 'primary',
  disabled = false,
  hint,
  icon,
  accessibilityLabel,
}: ButtonProps) {
  const { p } = useCabTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.declined : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.declined : p.rule;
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

export interface IconButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly onPress: () => void;
  readonly hint?: string;
  readonly disabled?: boolean;
  readonly tone?: 'accent' | 'danger';
  readonly well?: boolean;
  readonly selected?: boolean;
}

export function IconButton({
  icon,
  label,
  onPress,
  hint,
  disabled = false,
  tone = 'accent',
  well = true,
  selected = false,
}: IconButtonProps) {
  const { p } = useCabTheme();
  const color = selected ? p.onAccent : tone === 'danger' ? p.declined : p.accent;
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
          opacity: disabled ? 0.45 : pressed && !well && !selected ? 0.6 : 1,
        },
      ]}
    >
      <Icon name={icon} size={22} color={color} weight="semibold" />
    </Pressable>
  );
}

/** A symbol on the leading edge, one line, then the action. */
export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
}) {
  const { p } = useCabTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <View style={styles.emptyRow}>
        <View style={[styles.emptyDisc, { backgroundColor: p.well }]}>
          <Icon name={icon} size={28} color={p.accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>
          {title}
        </Text>
      </View>
      {children}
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
  const { p } = useCabTheme();
  const color = tone === 'error' ? p.declined : p.accent;
  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { borderStartColor: color, backgroundColor: p.well }]}
    >
      <Icon name={tone === 'error' ? 'overdue' : 'info'} size={20} color={color} />
      <Text style={[styles.bannerText, { color: p.ink }]}>{text}</Text>
      {onDismiss ? (
        <IconButton icon="close" well={false} label="Dismiss message" onPress={onDismiss} />
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useCabTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

/** A tappable list row at least 56pt tall with an optional leading symbol and a trailing chevron. */
export function Row({
  title,
  subtitle,
  trailing,
  icon,
  onPress,
  accessibilityLabel,
  hint,
}: {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  icon?: IconName;
  onPress?: () => void;
  accessibilityLabel?: string;
  hint?: string;
}) {
  const { p } = useCabTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? (subtitle ? `${title}, ${subtitle}` : title)}
      accessibilityHint={hint}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : 'transparent' },
      ]}
    >
      {icon ? <Icon name={icon} size={22} color={p.accent} /> : null}
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: p.ink }]}>{title}</Text>
        {subtitle ? <Text style={[styles.rowSub, { color: p.muted }]}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </Pressable>
  );
}

/** A figure with a micro label above it, in tabular numerals. */
export function Figure({
  label,
  value,
  size = 17,
  color,
}: {
  label: string;
  value: string;
  size?: number;
  color?: string;
}) {
  const { p } = useCabTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[microLabel, { color: p.muted }]}>{label}</Text>
      <Text style={[tabular, { color: color ?? p.ink, fontSize: size, fontWeight: '600' }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: 1 },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space.xl,
    marginBottom: space.s,
    paddingBottom: space.xs,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1 },
  sectionText: { flexShrink: 1 },
  button: {
    minHeight: MIN_TARGET + 6,
    borderRadius: RADIUS.chip,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: space.s,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    marginTop: space.s,
  },
  buttonText: { fontSize: 17, fontWeight: '700' },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.panel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    borderWidth: 1,
    borderRadius: RADIUS.panel,
    padding: space.l,
    marginBottom: space.l,
    gap: space.s,
  },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  emptyDisc: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { flex: 1, fontSize: 20, lineHeight: 25, fontWeight: '700' },
  banner: {
    borderStartWidth: 4,
    borderRadius: RADIUS.chip,
    padding: space.m,
    marginBottom: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  bannerText: { flex: 1, fontSize: 15, lineHeight: 21 },
  body: { fontSize: 16, lineHeight: 23, marginBottom: space.s },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    paddingVertical: space.s,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  rowSub: { fontSize: 14, lineHeight: 19, marginTop: 1 },
});
