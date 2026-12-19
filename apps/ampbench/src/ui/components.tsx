import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKeyboardVisible } from './useKeyboardVisible';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, smallCaps, space, useBenchTheme } from './theme';
import { KeyboardFill } from './KeyboardFill';

function ScreenFooter({ footer, inFlow = false }: { footer: ReactNode; inFlow?: boolean }) {
  const { p } = useBenchTheme();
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
  const { p } = useBenchTheme();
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

interface ListScreenProps<T> {
  header: ReactNode;
  data: readonly T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => ReactNode;
  empty?: ReactNode;
  footer?: ReactNode;
  /** Changes that rows depend on besides `data` (for example the selected row). */
  extraData?: unknown;
}

/** Same page chrome as Screen, but rows are recycled by FlashList so lists that grow with use stay smooth. */
export function ListScreen<T>({
  header,
  data,
  keyExtractor,
  renderItem,
  empty,
  footer,
  extraData,
}: ListScreenProps<T>) {
  const { p } = useBenchTheme();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardFill style={{ flex: 1, backgroundColor: p.canvas }}>
      <View style={{ flex: 1 }}>
        <FlashList
          data={data}
          extraData={extraData}
          keyExtractor={keyExtractor}
          renderItem={({ item }) => <View style={styles.column}>{renderItem(item)}</View>}
          ListHeaderComponent={<View style={styles.column}>{header}</View>}
          ListEmptyComponent={empty ? <View style={styles.column}>{empty}</View> : null}
          contentInsetAdjustmentBehavior="automatic"
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            ...styles.scroll,
            paddingBottom: footer ? space.l : 40 + insets.bottom,
          }}
        />
      </View>
      {footer ? <ScreenFooter footer={footer} inFlow /> : null}
    </KeyboardFill>
  );
}

/** Page heading: reference line, heavy title and a short note. */
export function PageHeader({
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
  const { p } = useBenchTheme();
  return (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <View style={styles.headerText}>
          <Text style={[styles.reference, { color: p.accent }]}>{reference}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>
            {title}
          </Text>
        </View>
        {right}
      </View>
      {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  const { p } = useBenchTheme();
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
  const { p } = useBenchTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.over : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.over : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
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

/** Search field with a clear key. */
export function SearchBox({
  label,
  hint,
  value,
  onChangeText,
  placeholder,
}: {
  label: string;
  hint: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
}) {
  const { p } = useBenchTheme();
  return (
    <View style={[styles.searchRow, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={p.muted}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        maxLength={80}
        style={[styles.searchInput, { color: p.ink }]}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText('')}
          style={styles.searchClear}
        >
          <Text style={[styles.searchClearText, { color: p.accent }]}>Clear</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Field({
  label,
  help,
  error,
  unit,
  ...input
}: TextInputProps & { label: string; help?: string; error?: string | null; unit?: string }) {
  const { p } = useBenchTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View
        style={[
          styles.inputRow,
          { backgroundColor: p.panel, borderColor: error ? p.over : p.rule },
          input.multiline ? styles.multiline : null,
        ]}
      >
        <TextInput
          accessibilityLabel={unit ? `${label}, ${unit}` : label}
          accessibilityHint={help}
          placeholderTextColor={p.muted}
          autoCorrect={false}
          style={[styles.input, { color: p.ink }, input.multiline ? styles.multilineInput : null]}
          {...input}
        />
        {unit ? (
          <Text
            accessibilityElementsHidden
            importantForAccessibility="no"
            style={[styles.unit, smallCaps, { color: p.muted }]}
          >
            {unit}
          </Text>
        ) : null}
      </View>
      {error ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.help, { color: p.over }]}
        >{`Problem: ${error}`}</Text>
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
  help,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels: Readonly<Record<T, string>>;
  help?: string;
}) {
  const { p } = useBenchTheme();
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
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** Quick-pick chips that fill a text field, for example common conductor sizes. */
export function QuickPicks({
  label,
  options,
  onPick,
}: {
  label: string;
  options: readonly string[];
  onPick: (v: string) => void;
}) {
  const { p } = useBenchTheme();
  return (
    <View style={styles.chips} accessibilityLabel={label}>
      {options.map((o) => (
        <Pressable
          key={o}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${o}`}
          onPress={() => {
            hapticSelection();
            onPick(o);
          }}
          style={[styles.pick, { borderColor: p.rule, backgroundColor: p.panel }]}
        >
          <Text style={[styles.chipText, { color: p.ink }]}>{o}</Text>
        </Pressable>
      ))}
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
  const { p } = useBenchTheme();
  const c = tone === 'error' ? p.over : p.ink;
  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { borderStartColor: tone === 'error' ? p.over : p.accent, backgroundColor: p.well },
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
          <Text style={[styles.chipText, { color: c }]}>Dismiss</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Body({ children, muted = false }: { children: ReactNode; muted?: boolean }) {
  const { p } = useBenchTheme();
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
  const { p } = useBenchTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={styles.headerLink}
    >
      <Text style={[styles.headerLinkText, { color: p.accent }]}>{label}</Text>
    </Pressable>
  );
}

/** A tappable row with a title, optional detail line and a trailing value. */
export function Row({
  title,
  detail,
  trailing,
  onPress,
  accessibilityLabel,
}: {
  title: string;
  detail?: string;
  trailing?: string;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const { p } = useBenchTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: p.ink }]}>{title}</Text>
        {detail ? (
          <Text numberOfLines={2} style={[styles.rowDetail, { color: p.muted }]}>
            {detail}
          </Text>
        ) : null}
      </View>
      {trailing ? <Text style={[styles.rowTrailing, { color: p.muted }]}>{trailing}</Text> : null}
    </Pressable>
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
  headerText: { flex: 1 },
  reference: {
    fontFamily: fonts.mono,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: space.xs,
  },
  title: {
    fontFamily: fonts.body,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  note: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, marginTop: space.s },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: space.xxl,
    marginBottom: space.m,
    paddingBottom: space.xs,
    borderBottomWidth: 2,
  },
  section: { fontFamily: fonts.body, fontSize: 14, fontWeight: '800', letterSpacing: 1.4 },
  button: {
    minHeight: MIN_TARGET + 6,
    borderRadius: 8,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: space.s,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.l,
    marginTop: space.s,
  },
  buttonText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  searchRow: {
    minHeight: MIN_TARGET + 6,
    borderWidth: 1,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingStart: space.m,
    paddingEnd: space.xs,
    marginBottom: space.s,
  },
  searchInput: {
    flex: 1,
    minHeight: MIN_TARGET,
    fontFamily: fonts.body,
    fontSize: 17,
    paddingVertical: 0,
  },
  searchClear: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.s,
  },
  searchClearText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '700' },
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  inputRow: {
    minHeight: MIN_TARGET + 4,
    borderWidth: 1,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.m,
  },
  input: {
    flex: 1,
    minHeight: MIN_TARGET,
    fontSize: 18,
    fontFamily: fonts.mono,
    paddingVertical: 0,
  },
  unit: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', marginStart: space.s },
  multiline: { minHeight: 96, alignItems: 'flex-start' },
  multilineInput: { textAlignVertical: 'top', paddingTop: space.m, fontFamily: fonts.body },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: {
    minHeight: MIN_TARGET,
    justifyContent: 'center',
    paddingHorizontal: space.m,
    borderWidth: 1,
    borderRadius: 8,
  },
  pick: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.s,
    borderWidth: 1,
    borderRadius: 8,
  },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  clear: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.s,
  },
  banner: {
    borderStartWidth: 4,
    borderRadius: 4,
    padding: space.m,
    marginBottom: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  bannerText: { flex: 1, fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, marginBottom: space.s },
  headerLink: {
    minHeight: MIN_TARGET,
    minWidth: MIN_TARGET,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  headerLinkText: { fontFamily: fonts.body, fontSize: 17, fontWeight: '600' },
  row: {
    minHeight: MIN_TARGET + 12,
    borderWidth: 1,
    borderRadius: 8,
    padding: space.m,
    marginBottom: space.s,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
  },
  rowText: { flex: 1 },
  rowTitle: { fontFamily: fonts.body, fontSize: 17, fontWeight: '700' },
  rowDetail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: 2 },
  rowTrailing: { fontFamily: fonts.mono, fontSize: 13 },
});
