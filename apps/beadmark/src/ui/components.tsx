import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from './useKeyboardVisible';
import { fonts, MIN_TARGET, space, tabular, useBeadTheme } from './theme';
import { KeyboardFill } from './KeyboardFill';

function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useBeadTheme();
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

/** Frame with an optional pinned footer, for screens that own a list. */
export function ScreenFrame({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const { p } = useBeadTheme();
  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      {children}
      {footer ? <ScreenFooter footer={footer} /> : null}
    </View>
  );
}

export function Screen({
  children,
  footer,
  overlay,
}: {
  children: ReactNode;
  footer?: ReactNode;
  overlay?: ReactNode;
}) {
  const { p } = useBeadTheme();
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
      {overlay}
    </KeyboardFill>
  );
}

/**
 * Content padding for a list screen: keeps a 720pt column on tablets and leaves room for the pinned footer.
 * Pass headerless for a screen without a navigation bar, so the first row clears the status bar.
 */
export function useListStyle(
  hasFooter: boolean,
  headerless = false,
): { paddingHorizontal: number; paddingTop: number; paddingBottom: number } {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  return {
    paddingHorizontal: Math.max(20, (width - 720) / 2),
    paddingTop: (headerless ? insets.top : 0) + space.l,
    paddingBottom: (hasFooter ? 140 : 40) + insets.bottom,
  };
}

/** Panel heading: condensed reference line, heavy title and a steel rule. */
export function PanelHeader({
  reference,
  title,
  note,
  right,
}: {
  reference: string;
  title: string;
  note?: string;
  right?: ReactNode;
}) {
  const { p } = useBeadTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.reference, tabular, { color: p.accent }]}>{reference}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>
            {title}
          </Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      <View style={[styles.rule, { backgroundColor: p.ink }]} />
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useBeadTheme();
  return (
    <View style={[styles.sectionRow, { borderBottomColor: p.ink }]}>
      <Text accessibilityRole="header" style={[styles.section, { color: p.ink }]}>
        {children.toUpperCase()}
      </Text>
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
}: {
  label: string;
  onPress: () => void;
  kind?: 'primary' | 'quiet' | 'danger';
  disabled?: boolean;
  hint?: string;
}) {
  const { p } = useBeadTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.reject : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.reject : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** A large stamp-style decision button used to log ACCEPT or REJECT. */
export function StampButton({
  word,
  color,
  onPress,
  disabled,
  hint,
}: {
  word: string;
  color: string;
  onPress: () => void;
  disabled?: boolean;
  hint: string;
}) {
  const { p } = useBeadTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${word}. Stamps and logs this inspection`}
      accessibilityHint={hint}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stampButton,
        {
          borderColor: color,
          backgroundColor: pressed ? p.well : p.panel,
          opacity: disabled ? 0.5 : 1,
        },
      ]}
    >
      <Text style={[styles.stampButtonText, { color }]} adjustsFontSizeToFit numberOfLines={1}>
        {word}
      </Text>
    </Pressable>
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
  const { p } = useBeadTheme();
  const c = tone === 'error' ? p.reject : p.ink;
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { borderLeftColor: tone === 'error' ? p.reject : p.accent, backgroundColor: p.well },
      ]}
    >
      <Text style={[styles.bannerText, { color: c }]}>{text}</Text>
      {onDismiss ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss message"
          onPress={onDismiss}
          style={styles.clear}
        >
          <Text style={[styles.linkText, { color: c }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useBeadTheme();
  return <Text style={[styles.body, { color: muted ? p.muted : p.ink }]}>{children}</Text>;
}

export function HeaderLink({
  label,
  onPress,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
}) {
  const { p } = useBeadTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={styles.headerLink}
    >
      <Text style={[styles.linkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

/** A single labelled figure in a recessed well. */
export function Readout({
  label,
  value,
  unit,
  color,
  onPress,
  selected = false,
  disabled = false,
}: {
  label: string;
  value: string;
  unit?: string;
  color?: string;
  onPress?: () => void;
  selected?: boolean;
  disabled?: boolean;
}) {
  const { p } = useBeadTheme();
  const body = (
    <>
      <Text style={[styles.readoutLabel, { color: selected ? p.accent : p.muted }]}>
        {label.toUpperCase()}
      </Text>
      <Text
        style={[styles.readoutValue, tabular, { color: color ?? p.ink }]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
      {selected ? (
        <Text style={[styles.readoutUnit, { color: p.accent, fontWeight: '800' }]}>SHOWING</Text>
      ) : unit ? (
        <Text style={[styles.readoutUnit, { color: p.muted }]}>{unit}</Text>
      ) : null}
    </>
  );
  const valueText = `${label}: ${value}${unit ? ` ${unit}` : ''}`;
  if (!onPress) {
    return (
      <View
        style={[styles.readout, { backgroundColor: p.well, borderColor: 'transparent' }]}
        accessible
        accessibilityLabel={valueText}
      >
        {body}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${valueText}. ${selected ? 'Selected, showing only this status. Tap to show all welders.' : 'Tap to filter welders.'}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.readout,
        {
          backgroundColor: selected ? p.panel : p.well,
          borderColor: selected ? p.accent : 'transparent',
          opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
        },
      ]}
    >
      {body}
    </Pressable>
  );
}

export function EmptyCard({ title, text }: { title: string; text: string }) {
  const { p } = useBeadTheme();
  return (
    <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
      <Text style={[styles.emptyTitle, { color: p.ink }]}>{title}</Text>
      <Body muted>{text}</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 20, paddingTop: space.l },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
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
  header: { marginBottom: space.xl },
  headerRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.m },
  reference: {
    fontFamily: fonts.stamp,
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 1.6,
    marginBottom: space.xs,
  },
  title: {
    fontFamily: fonts.stamp,
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginTop: space.s },
  rule: { height: 3, marginTop: space.l },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: space.xxl,
    marginBottom: space.m,
    paddingBottom: space.xs,
    borderBottomWidth: 2,
  },
  section: { fontFamily: fonts.stamp, fontSize: 16, fontWeight: '900', letterSpacing: 1.6 },
  button: {
    minHeight: MIN_TARGET + 6,
    borderRadius: 0,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
    marginTop: space.s,
  },
  buttonText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  stampButton: {
    flex: 1,
    minHeight: 68,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.m,
  },
  stampButtonText: { fontFamily: fonts.stamp, fontSize: 30, fontWeight: '900', letterSpacing: 3 },
  banner: {
    borderLeftWidth: 4,
    padding: space.m,
    marginBottom: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 23, marginBottom: space.s },
  clear: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.s,
  },
  headerLink: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  linkText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
  readout: {
    flex: 1,
    minWidth: 96,
    paddingVertical: space.s,
    paddingHorizontal: space.m,
    borderWidth: 2,
  },
  readoutLabel: { fontFamily: fonts.stamp, fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  readoutValue: { fontFamily: fonts.body, fontSize: 26, fontWeight: '800', marginTop: 2 },
  readoutUnit: { fontFamily: fonts.body, fontSize: 13 },
  empty: { borderWidth: 1, padding: space.xl, marginBottom: space.l },
  emptyTitle: {
    fontFamily: fonts.stamp,
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '900',
    marginBottom: space.s,
  },
});
