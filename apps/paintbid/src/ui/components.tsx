import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Status } from '../domain/index.ts';
import { STATUS_LABELS } from '../domain/index.ts';
import { KeyboardFill } from './KeyboardFill';
import { fonts, MIN_TARGET, space, STATUS_ICONS, statusColor, tabular, useBidTheme } from './theme';
import { useKeyboardVisible } from './useKeyboardVisible';

export const CONTENT_MAX = 720;

export function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useBidTheme();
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
  const { p } = useBidTheme();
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

/** Small uppercase label with letter spacing over a hairline. */
export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useBidTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.rule }]}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.muted }]}>
        {children.toUpperCase()}
      </Text>
      {right}
    </View>
  );
}

export function Button({
  label,
  onPress,
  icon,
  kind = 'primary',
  disabled = false,
  hint,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  icon?: IconName;
  kind?: 'primary' | 'quiet' | 'danger';
  disabled?: boolean;
  hint?: string;
  accessibilityLabel?: string;
}) {
  const { p } = useBidTheme();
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

/** Icon-only key for universal actions. `label` is the spoken name. */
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
  tone?: 'accent' | 'danger';
  well?: boolean;
  selected?: boolean;
}) {
  const { p } = useBidTheme();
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

/** A status chip: symbol, word and colour together. */
export function StatusChip({ status }: { status: Status }) {
  const { p } = useBidTheme();
  const color = statusColor(p, status);
  return (
    <View
      accessible
      accessibilityLabel={`Status ${STATUS_LABELS[status].toLowerCase()}`}
      style={[styles.chip, { borderColor: color, backgroundColor: p.well }]}
    >
      <Icon name={STATUS_ICONS[status]} size={14} color={color} weight="semibold" />
      <Text style={[styles.chipText, { color }]}>{STATUS_LABELS[status]}</Text>
    </View>
  );
}

/** Empty state: a large symbol, one line, then the action as children. */
export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
}) {
  const { p } = useBidTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <View style={[styles.emptyDisc, { backgroundColor: p.well }]}>
        <Icon name={icon} size={36} color={p.accent} />
      </View>
      <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>
        {title}
      </Text>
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
  const { p } = useBidTheme();
  const c = tone === 'error' ? p.declined : p.ink;
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { borderStartColor: tone === 'error' ? p.declined : p.accent, backgroundColor: p.well },
      ]}
    >
      <Icon name={tone === 'error' ? 'warning' : 'info'} size={20} color={c} />
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? (
        <IconButton icon="close" well={false} label="Dismiss message" onPress={onDismiss} />
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useBidTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

/** A label and a figure on one row, with an optional leading symbol. */
export function FigureRow({
  label,
  value,
  icon,
  strong = false,
}: {
  label: string;
  value: string;
  icon?: IconName;
  strong?: boolean;
}) {
  const { p } = useBidTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[styles.figureRow, { borderBottomColor: p.rule }]}
    >
      {icon ? <Icon name={icon} size={18} color={p.muted} /> : null}
      <Text
        style={[
          styles.figureLabel,
          { color: strong ? p.ink : p.muted, fontWeight: strong ? '700' : '500' },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[styles.figureValue, tabular, { color: p.ink, fontWeight: strong ? '800' : '600' }]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' },
  footer: {
    position: 'absolute',
    start: 0,
    end: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: space.m,
    borderTopWidth: 1,
  },
  footerFlow: { position: 'relative' },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space.xl,
    marginBottom: space.s,
    paddingBottom: space.xs,
    borderBottomWidth: 1,
    minHeight: 32,
  },
  section: { fontFamily: fonts.heading, fontSize: 12, fontWeight: '700', letterSpacing: 1.6 },
  button: {
    minHeight: MIN_TARGET + 6,
    borderRadius: 12,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: space.s,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
    marginTop: space.s,
  },
  buttonText: { fontFamily: fonts.heading, fontSize: 17, fontWeight: '700' },
  iconButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontFamily: fonts.heading, fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  empty: {
    borderWidth: 1,
    borderRadius: 14,
    padding: space.xl,
    alignItems: 'center',
    marginVertical: space.l,
  },
  emptyDisc: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.m,
  },
  emptyTitle: {
    fontFamily: fonts.heading,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: space.s,
  },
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
  figureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    minHeight: 48,
    borderBottomWidth: 1,
    paddingVertical: space.xs,
  },
  figureLabel: { flex: 1, fontFamily: fonts.body, fontSize: 16 },
  figureValue: { fontFamily: fonts.body, fontSize: 17 },
});
