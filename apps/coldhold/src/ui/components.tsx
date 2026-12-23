import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { BOARD_STATUS_KEYS, type BoardStatus } from '../domain/board.ts';
import { t } from '../i18n';
import { fonts, MIN_TARGET, radius, space, statusLook, useHoldTheme, type StatusLook } from './theme.ts';
import { Text } from './Text';

export function Heading({ eyebrow, title, note, right }: { eyebrow?: string; title: string; note?: string; right?: ReactNode }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.flex}>
          {eyebrow ? <Text style={[styles.eyebrow, { color: p.muted }]}>{eyebrow}</Text> : null}
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, icon, right }: { children: string; icon?: StatusLook; right?: string }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.sectionRow}>
      {icon ? <Icon name={icon.icon} size={18} color={icon.ink} weight="semibold" /> : null}
      <Text accessibilityRole="header" style={[styles.section, styles.flex, { color: p.ink }]}>{children}</Text>
      {right ? <Text style={[styles.sectionRight, { color: p.muted }]}>{right}</Text> : null}
    </View>
  );
}

/** Status as a symbol and a word on a quiet fill; colour is never the only signal. */
export function StatusChip({ status, word, large = false }: { status: BoardStatus; word?: string; large?: boolean }) {
  const { p } = useHoldTheme();
  const look = statusLook(p, status);
  return (
    <View style={[styles.chip, large && styles.chipLarge, { backgroundColor: look.soft }]}>
      <Icon name={look.icon} size={large ? 18 : 14} color={look.ink} weight="bold" />
      <Text style={[styles.chipText, large && styles.chipTextLarge, { color: look.ink }]}>{word ?? t(BOARD_STATUS_KEYS[status])}</Text>
    </View>
  );
}

/** A symbol in a softly filled square: the mark of a unit, a settings row or an empty state. */
export function Badge({ look, size = 40 }: { look: StatusLook; size?: number }) {
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.3, backgroundColor: look.soft }]}>
      <Icon name={look.icon} size={size * 0.55} color={look.ink} weight="semibold" />
    </View>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { p } = useHoldTheme();
  return <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }, style]}>{children}</View>;
}

export interface ButtonProps {
  label: string; onPress: () => void; icon?: IconName; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string; testID?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, icon, kind = 'primary', disabled = false, hint, testID, style }: ButtonProps) {
  const { p } = useHoldTheme();
  const look = {
    primary: { bg: p.accent, fg: p.onAccent },
    quiet: { bg: p.well, fg: p.ink },
    danger: { bg: p.outSoft, fg: p.out },
  }[kind];
  const off = disabled && kind === 'primary';
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: off ? p.well : look.bg, opacity: disabled && !off ? 0.5 : pressed ? 0.8 : 1 }, style]}
    >
      {icon ? <Icon name={icon} size={20} color={off ? p.muted : look.fg} weight="semibold" /> : null}
      <Text style={[styles.buttonText, { color: off ? p.muted : look.fg }]}>{label}</Text>
    </Pressable>
  );
}

/** A symbol-only control with a spoken name and a full touch target. */
export function IconButton({ icon, label, onPress, tone = 'accent', filled = false, hint, disabled = false, testID }: {
  icon: IconName; label: string; onPress: () => void; tone?: 'accent' | 'ink' | 'muted' | 'danger'; filled?: boolean; hint?: string; disabled?: boolean; testID?: string;
}) {
  const { p } = useHoldTheme();
  const color = { accent: p.accent, ink: p.ink, muted: p.muted, danger: p.out }[tone];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, filled && { backgroundColor: p.well }, { opacity: disabled ? 0.35 : pressed ? 0.6 : 1 }]}
    >
      <Icon name={icon} size={22} color={color} weight="medium" />
    </Pressable>
  );
}

/** `spoken` replaces the text for screen readers, for temperatures in words. */
export function Banner({ text, spoken, tone = 'info', onDismiss }: { text: string; spoken?: string; tone?: 'info' | 'error' | 'due'; onDismiss?: () => void }) {
  const { p } = useHoldTheme();
  const look = {
    info: { ink: p.accent, soft: p.coldSoft, icon: 'info' },
    error: { ink: p.out, soft: p.outSoft, icon: 'warning' },
    due: { ink: p.due, soft: p.dueSoft, icon: 'clock' },
  }[tone] as StatusLook;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={[styles.banner, { backgroundColor: look.soft }]}>
      <Icon name={look.icon} size={20} color={look.ink} weight="semibold" />
      <Text accessibilityLabel={spoken} style={[styles.bannerText, { color: p.ink }]}>{text}</Text>
      {onDismiss ? <IconButton icon="close" tone="muted" label={t('common.dismiss')} onPress={onDismiss} /> : null}
    </View>
  );
}

export function Body({ children, muted = false, center = false }: { children: ReactNode; muted?: boolean; center?: boolean }) {
  const { p } = useHoldTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }, center && styles.center]}>{children}</Text>;
}

/** A designed empty screen: symbol, one line, one sentence and the action that fills it. */
export function EmptyState({ look, title, body, children }: { look: StatusLook; title: string; body?: string; children?: ReactNode }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.empty}>
      <Badge look={look} size={72} />
      <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>{title}</Text>
      {body ? <Body muted center>{body}</Body> : null}
      {children ? <View style={styles.emptyActions}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: { marginBottom: space.l },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  eyebrow: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', marginBottom: 2 },
  title: { fontFamily: fonts.body, fontSize: 34, lineHeight: 41, fontWeight: '800', letterSpacing: -0.5 },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, marginTop: space.xs },
  sectionRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.xl, marginBottom: space.s + 2 },
  section: { fontFamily: fonts.body, fontSize: 20, lineHeight: 26, fontWeight: '700', letterSpacing: -0.2 },
  sectionRight: { fontFamily: fonts.body, fontSize: 15, fontVariant: ['tabular-nums'] },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: radius.chip, paddingHorizontal: space.s, paddingVertical: space.xs, alignSelf: 'flex-start', flexShrink: 1 },
  chipLarge: { gap: space.s, paddingHorizontal: space.m, paddingVertical: 7, borderRadius: 999 },
  chipText: { fontFamily: fonts.body, fontSize: 14, fontWeight: '700', flexShrink: 1 },
  chipTextLarge: { fontSize: 17 },
  badge: { alignItems: 'center', justifyContent: 'center' },
  card: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.card, padding: space.l, marginBottom: space.m },
  button: { minHeight: 54, borderRadius: radius.control, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, paddingVertical: space.s },
  buttonText: { fontFamily: fonts.body, fontSize: 18, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  iconButton: { minWidth: MIN_TARGET, minHeight: MIN_TARGET, borderRadius: MIN_TARGET / 2, alignItems: 'center', justifyContent: 'center' },
  banner: { borderRadius: radius.control, paddingHorizontal: space.m, paddingVertical: space.m, marginBottom: space.m, flexDirection: 'row', alignItems: 'center', gap: space.m },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21, fontWeight: '500' },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23 },
  empty: { alignItems: 'center', paddingVertical: space.xxl, paddingHorizontal: space.l, gap: space.s },
  emptyTitle: { fontFamily: fonts.body, fontSize: 22, lineHeight: 28, fontWeight: '700', textAlign: 'center', marginTop: space.s },
  emptyActions: { alignSelf: 'stretch', gap: space.s, marginTop: space.l },
});
