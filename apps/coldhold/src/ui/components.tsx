import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from './useKeyboardVisible';
import { BOARD_WORDS, type BoardStatus } from '../domain/board.ts';
import { fonts, MIN_TARGET, space, statusColor, tabular, useHoldTheme } from './theme.ts';
import { KeyboardFill } from './KeyboardFill';

function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useHoldTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  return (
    <View style={[styles.footer, inFlow && styles.footerFlow, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
      <View style={styles.column}>{footer}</View>
    </View>
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useHoldTheme();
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
      {footer ? <ScreenFooter footer={footer} inFlow /> : null}
    </KeyboardFill>
  );
}

/** Two-tone rule, ice then ember: the thermometer bulb split, used once under each screen title. */
export function SplitRule() {
  const { p } = useHoldTheme();
  return (
    <View style={styles.rule} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.ruleCold, { backgroundColor: p.cold }]} />
      <View style={[styles.ruleHot, { backgroundColor: p.hot }]} />
    </View>
  );
}

export function Heading({ eyebrow, title, note, right }: { eyebrow?: string; title: string; note?: string; right?: ReactNode }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          {eyebrow ? <Text style={[styles.eyebrow, tabular, { color: p.muted }]}>{eyebrow}</Text> : null}
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      <SplitRule />
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.sectionRow}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children}</Text>
      {right}
    </View>
  );
}

/** Status in words with a solid indicator bar; colour is never the only signal. */
export function StatusTag({ status, word }: { status: BoardStatus; word?: string }) {
  const { p } = useHoldTheme();
  const c = statusColor(p, status);
  return (
    <View style={[styles.tag, { borderColor: c }]}>
      <View style={[styles.tagBar, { backgroundColor: c }]} />
      <Text style={[styles.tagText, { color: c }]}>{word ?? BOARD_WORDS[status]}</Text>
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
}) {
  const { p } = useHoldTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.out : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.out : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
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

export function Banner({ text, tone = 'info', onDismiss }: { text: string; tone?: 'info' | 'error'; onDismiss?: () => void }) {
  const { p } = useHoldTheme();
  const c = tone === 'error' ? p.out : p.ink;
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderStartColor: tone === 'error' ? p.out : p.accent, backgroundColor: p.well }]}>
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={onDismiss} style={styles.small}>
          <Text style={[styles.smallText, { color: c }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useHoldTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({ label, onPress, hint }: { label: string; onPress: () => void; hint?: string }) {
  const { p } = useHoldTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} onPress={onPress} style={styles.headerLink}>
      <Text style={[styles.headerLinkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  footerFlow: { position: 'relative' },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  eyebrow: { fontFamily: fonts.body, fontSize: 14, fontWeight: '600', marginBottom: space.xs },
  title: { fontFamily: fonts.body, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.6 },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginTop: space.s },
  rule: { flexDirection: 'row', height: 4, marginTop: space.l, borderRadius: 2, overflow: 'hidden' },
  ruleCold: { flex: 3 },
  ruleHot: { flex: 1 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: space.xl, marginBottom: space.m },
  section: { fontFamily: fonts.body, fontSize: 20, fontWeight: '800', letterSpacing: -0.2 },
  tag: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 4, overflow: 'hidden', alignSelf: 'flex-start' },
  tagBar: { width: 5, alignSelf: 'stretch' },
  tagText: { fontFamily: fonts.body, fontSize: 13, fontWeight: '800', letterSpacing: 0.8, paddingHorizontal: 7, paddingVertical: 3 },
  button: { minHeight: MIN_TARGET + 8, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, paddingVertical: space.s, marginTop: space.s },
  buttonText: { fontFamily: fonts.body, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  banner: { borderStartWidth: 4, borderRadius: 4, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  small: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  smallText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
  headerLink: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  headerLinkText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
});
