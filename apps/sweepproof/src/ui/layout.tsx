import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { IconButton } from './controls';
import { KeyboardFill } from './KeyboardFill';
import { fonts, MIN_TARGET, PANEL_RADIUS, space, useSweepTheme } from './theme';
import { useKeyboardVisible } from './useKeyboardVisible';

export const CONTENT_MAX = 720;

export function ScreenFooter({ footer }: { footer: ReactNode }) {
  const { p } = useSweepTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  return (
    <View style={[styles.footer, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
      <View style={styles.column}>{footer}</View>
    </View>
  );
}

/** Scrolling screen with an optional footer that stays above the keyboard. */
export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useSweepTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="interactive"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.scroll, { paddingBottom: footer ? space.l : 40 + insets.bottom }]}
      >
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {footer ? <ScreenFooter footer={footer} /> : null}
    </KeyboardFill>
  );
}

/** Title row: a tinted symbol tile, the title, optional trailing controls. */
export function ScreenTitle({ icon, title, note, right }: { icon: IconName; title: string; note?: string; right?: ReactNode }) {
  const { p } = useSweepTheme();
  return (
    <View style={styles.titleBlock}>
      <View style={styles.titleRow}>
        <View style={[styles.tile, { backgroundColor: p.well }]}>
          <Icon name={icon} size={26} color={p.accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]} numberOfLines={2}>{title}</Text>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, right, icon }: { children: string; right?: ReactNode; icon?: IconName }) {
  const { p } = useSweepTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.rule }]}>
      <View style={styles.sectionTitle}>
        {icon ? <Icon name={icon} size={18} color={p.accent} weight="semibold" /> : null}
        <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children}</Text>
      </View>
      {right}
    </View>
  );
}

export function Panel({ children }: { children: ReactNode }) {
  const { p } = useSweepTheme();
  return <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>{children}</View>;
}

/** Designed empty state: symbol disc, one line, then the action. */
export function EmptyState({ icon, title, children }: { icon: IconName; title: string; children?: ReactNode }) {
  const { p } = useSweepTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <View style={styles.emptyRow}>
        <View style={[styles.emptyDisc, { backgroundColor: p.well }]}>
          <Icon name={icon} size={30} color={p.accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.emptyTitle, { color: p.ink }]}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

export interface BannerAction {
  readonly label: string;
  readonly icon: IconName;
  readonly onPress: () => void;
  readonly accessibilityLabel?: string;
}

export function Banner({ text, tone = 'info', onDismiss, action }: {
  text: string; tone?: 'info' | 'error'; onDismiss?: () => void; action?: BannerAction;
}) {
  const { p } = useSweepTheme();
  const color = tone === 'error' ? p.missed : p.accent;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderLeftColor: color, backgroundColor: p.well }]}>
      <Icon name={tone === 'error' ? 'overdue' : 'info'} size={20} color={color} />
      <Text style={[styles.bannerText, { color: p.ink }]}>{text}</Text>
      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.accessibilityLabel ?? action.label}
          onPress={action.onPress}
          style={({ pressed }) => [styles.bannerAction, { opacity: pressed ? 0.6 : 1 }]}
        >
          <Icon name={action.icon} size={18} color={color} weight="semibold" />
          <Text style={[styles.bannerActionText, { color }]}>{action.label}</Text>
        </Pressable>
      ) : null}
      {onDismiss ? <IconButton icon="close" well={false} label="Dismiss message" onPress={onDismiss} /> : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useSweepTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  titleBlock: { marginBottom: space.l },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  tile: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.heading, fontSize: 26, lineHeight: 32, fontWeight: '700' },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, marginTop: space.s },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: space.xl, marginBottom: space.m, paddingBottom: space.xs, borderBottomWidth: StyleSheet.hairlineWidth },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: space.s, flexShrink: 1 },
  section: { fontFamily: fonts.heading, fontSize: 17, fontWeight: '700' },
  panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PANEL_RADIUS, padding: space.l, marginBottom: space.m },
  empty: { borderWidth: 1, borderRadius: PANEL_RADIUS, padding: space.l, marginBottom: space.l, gap: space.s },
  emptyRow: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  emptyDisc: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { flex: 1, fontFamily: fonts.heading, fontSize: 20, lineHeight: 25, fontWeight: '700' },
  banner: { borderLeftWidth: 4, borderRadius: 8, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  bannerAction: { minHeight: MIN_TARGET, paddingHorizontal: space.s, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  bannerActionText: { fontFamily: fonts.heading, fontSize: 15, fontWeight: '700' },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
});
