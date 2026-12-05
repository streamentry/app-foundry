import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from './useKeyboardVisible';
import { STATUS_WORD, type Status } from '../domain/calc';
import { fonts, MIN_TARGET, RADIUS, space, statusColor, useCoilTheme, useReducedMotion } from './theme';
import { KeyboardFill } from './KeyboardFill';

function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useCoilTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  return (
    <View style={[styles.footer, inFlow && styles.footerFlow, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
      <View style={styles.column}>{footer}</View>
    </View>
  );
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useCoilTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        automaticallyAdjustKeyboardInsets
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

/** Heading block: small-caps reference line, heavy title, optional note. */
export function PanelHeader({ reference, title, note, right }: { reference?: string; title: string; note?: string; right?: ReactNode }) {
  const { p } = useCoilTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          {reference ? <Text style={[styles.reference, { color: p.accent }]}>{reference.toUpperCase()}</Text> : null}
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{title}</Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  const { p } = useCoilTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.rule }]}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>{children.toUpperCase()}</Text>
    </View>
  );
}

/** Status in words with a solid indicator bar; colour is never the only signal. */
export function StatusTag({ status }: { status: Status }) {
  const { p } = useCoilTheme();
  const c = statusColor(p, status);
  return (
    <View style={[styles.tag, { borderColor: c }]}>
      <View style={[styles.tagBar, { backgroundColor: c }]} />
      <Text style={[styles.tagText, { color: c }]}>{STATUS_WORD[status]}</Text>
    </View>
  );
}

/** A gauge-set panel: a 4pt coloured rule on top (blue low side, red high side) over a raised surface. */
export function SidePanel({ side, title, children }: { side: 'low' | 'high' | 'air'; title: string; children: ReactNode }) {
  const { p } = useCoilTheme();
  const rule = side === 'low' ? p.low : side === 'high' ? p.high : p.ink;
  return (
    <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <View style={[styles.panelRule, { backgroundColor: rule }]} />
      <View style={styles.panelBody}>
        <Text accessibilityRole="header" style={[styles.panelTitle, { color: side === 'air' ? p.ink : rule }]}>{title.toUpperCase()}</Text>
        {children}
      </View>
    </View>
  );
}

/** Results crossfade for 150 ms when an input changes; with reduced motion they change instantly. */
export function CrossFade({ changeKey, children }: { changeKey: string; children: ReactNode }) {
  const reduced = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduced) {
      opacity.setValue(1);
      return;
    }
    opacity.setValue(0.4);
    Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();
  }, [changeKey, reduced, opacity]);
  return <Animated.View style={{ opacity }}>{children}</Animated.View>;
}

export function Button({ label, onPress, kind = 'primary', disabled = false, hint }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
}) {
  const { p } = useCoilTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.high : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.high : p.rule;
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
  const { p } = useCoilTheme();
  return (
    <View accessibilityRole="alert" style={[styles.banner, { borderStartColor: tone === 'error' ? p.high : p.accent, backgroundColor: p.well }]}>
      <Text style={[styles.bannerText, { color: p.ink }]}>{text}</Text>
      {onDismiss ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={onDismiss} style={styles.clear}>
          <Text style={[styles.linkText, { color: p.ink }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useCoilTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  const { p } = useCoilTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={styles.headerLink}>
      <Text style={[styles.linkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 760, alignSelf: 'center' },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
  footerFlow: { position: 'relative' },
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  headerText: { flex: 1 },
  reference: { fontFamily: fonts.body, fontSize: 13, fontWeight: '700', letterSpacing: 1.6, marginBottom: space.xs },
  title: { fontFamily: fonts.body, fontSize: 32, lineHeight: 38, fontWeight: '800', letterSpacing: -0.5 },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginTop: space.s },
  sectionRow: { marginTop: space.xxl, marginBottom: space.m, paddingBottom: space.xs, borderBottomWidth: 1 },
  section: { fontFamily: fonts.body, fontSize: 13, fontWeight: '800', letterSpacing: 1.6 },
  tag: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 3, overflow: 'hidden', alignSelf: 'flex-start' },
  tagBar: { width: 5, alignSelf: 'stretch' },
  tagText: { fontFamily: fonts.body, fontSize: 13, fontWeight: '800', letterSpacing: 1.1, paddingHorizontal: 8, paddingVertical: 4 },
  panel: { borderWidth: 1, borderRadius: RADIUS, overflow: 'hidden', marginBottom: space.l },
  panelRule: { height: 4 },
  panelBody: { padding: space.l },
  panelTitle: { fontFamily: fonts.body, fontSize: 13, fontWeight: '800', letterSpacing: 1.6, marginBottom: space.m },
  button: { minHeight: MIN_TARGET + 6, borderRadius: RADIUS, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  banner: { borderStartWidth: 4, borderRadius: 4, padding: space.m, marginBottom: space.l, flexDirection: 'row', alignItems: 'center', gap: space.s },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
  clear: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'center', paddingHorizontal: space.s },
  headerLink: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, justifyContent: 'center', alignItems: 'flex-end' },
  linkText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
});
