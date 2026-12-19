import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { KeyboardFill } from './KeyboardFill';
import { useKeyboardVisible } from './useKeyboardVisible';
import { fonts, MIN_TARGET, space, useLiftTheme } from './theme';

export const CONTENT_MAX = 720;

export function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useLiftTheme();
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
  const { p } = useLiftTheme();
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

/** Page heading: a small eyebrow over a heavy title, with an icon tile and trailing actions. */
export function PageHeader({
  eyebrow,
  title,
  icon,
  right,
}: {
  eyebrow: string;
  title: string;
  icon?: IconName;
  right?: ReactNode;
}) {
  const { p } = useLiftTheme();
  return (
    <View style={styles.header}>
      {icon ? (
        <View style={[styles.headerTile, { backgroundColor: p.well }]}>
          <Icon name={icon} size={26} color={p.accent} weight="semibold" />
        </View>
      ) : null}
      <View style={styles.flex}>
        <Text style={[styles.eyebrow, { color: p.muted }]}>{eyebrow}</Text>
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
  icon,
  right,
}: {
  children: string;
  icon?: IconName;
  right?: ReactNode;
}) {
  const { p } = useLiftTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.rule }]}>
      <View style={styles.sectionTitle}>
        {icon ? <Icon name={icon} size={16} color={p.accent} weight="semibold" /> : null}
        <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>
          {children.toUpperCase()}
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
  /** Native symbol left of the label, in the label's colour. */
  icon?: IconName;
  /** Full spoken name when the visible label is shortened. */
  accessibilityLabel?: string;
}) {
  const { p } = useLiftTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.fix : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.fix : p.rule;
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

/** Icon-only key (48pt) for universal actions. `label` is the spoken name. */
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
  const { p } = useLiftTheme();
  const color = selected ? p.onAccent : tone === 'danger' ? p.fix : p.accent;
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

/** A symbol, one short line, then the action. */
export function EmptyState({
  icon,
  title,
  children,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
}) {
  const { p } = useLiftTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <View style={styles.emptyRow}>
        <View style={[styles.emptyDisc, { backgroundColor: p.well }]}>
          <Icon name={icon} size={30} color={p.accent} />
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
  const { p } = useLiftTheme();
  const c = tone === 'error' ? p.fix : p.ink;
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { borderStartColor: tone === 'error' ? p.fix : p.accent, backgroundColor: p.well },
      ]}
    >
      <Icon
        name={tone === 'error' ? 'overdue' : 'info'}
        size={20}
        color={tone === 'error' ? p.fix : p.accent}
      />
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? (
        <IconButton icon="close" well={false} label="Dismiss message" onPress={onDismiss} />
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useLiftTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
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
  header: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.l },
  headerTile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontFamily: fonts.body,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: space.xl,
    marginBottom: space.m,
    paddingBottom: space.xs,
    borderBottomWidth: 1,
  },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1 },
  section: { fontFamily: fonts.heading, fontSize: 14, fontWeight: '800', letterSpacing: 1.4 },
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
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    borderWidth: 1,
    borderRadius: 14,
    padding: space.l,
    marginBottom: space.l,
    gap: space.s,
  },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  emptyDisc: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    flex: 1,
    fontFamily: fonts.heading,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '800',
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
});
