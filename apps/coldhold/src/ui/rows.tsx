import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { fonts, radius, space, useHoldTheme } from './theme.ts';
import { Text } from './Text';

/** Rows on one surface with hairlines between them, and an optional caption underneath. `plain` is for rows without a leading symbol. */
export function Group({ children, caption, plain = false }: { children: ReactNode; caption?: string; plain?: boolean }) {
  const { p } = useHoldTheme();
  const rows = Children.toArray(children);
  return (
    <View style={styles.block}>
      <View style={[styles.group, { backgroundColor: p.panel, borderColor: p.rule }]}>
        {rows.map((row, i) => (
          <Fragment key={i}>
            {i > 0 ? <View style={[styles.hairline, plain && styles.hairlinePlain, { backgroundColor: p.rule }]} /> : null}
            {row}
          </Fragment>
        ))}
      </View>
      {caption ? <Text style={[styles.caption, { color: p.muted }]}>{caption}</Text> : null}
    </View>
  );
}

function RowText({ label, detail, color }: { label: string; detail?: string; color: string }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.text}>
      <Text style={[styles.label, { color }]}>{label}</Text>
      {detail ? <Text style={[styles.detail, { color: p.muted }]}>{detail}</Text> : null}
    </View>
  );
}

export function Row({ icon, label, detail, value, onPress, danger = false, chevron = true, disabled = false, hint, testID }: {
  icon: IconName; label: string; detail?: string; value?: string; onPress: () => void; danger?: boolean; chevron?: boolean; disabled?: boolean; hint?: string; testID?: string;
}) {
  const { p } = useHoldTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={[label, detail, value].filter(Boolean).join(', ')}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: disabled ? 0.45 : 1, backgroundColor: pressed ? p.well : 'transparent' }]}
    >
      <Icon name={icon} size={22} color={danger ? p.out : p.accent} />
      {value ? (
        <View style={styles.pair}>
          <Text style={[styles.label, styles.pairLabel, { color: p.ink }]}>{label}</Text>
          <Text style={[styles.value, { color: p.muted }]}>{value}</Text>
        </View>
      ) : <RowText label={label} detail={detail} color={danger ? p.out : p.ink} />}
      {chevron ? <Icon name="chevronRight" size={15} color={p.muted} weight="semibold" /> : null}
    </Pressable>
  );
}

export function SwitchRow({ icon, label, detail, value, onChange, disabled = false, testID }: {
  icon: IconName; label: string; detail?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean; testID?: string;
}) {
  const { p } = useHoldTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={detail}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[styles.row, { opacity: disabled ? 0.45 : 1 }]}
    >
      <Icon name={icon} size={22} color={p.accent} />
      <RowText label={label} detail={detail} color={p.ink} />
      <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch value={value} trackColor={{ false: p.rule, true: p.accent }} thumbColor={p.panel} />
      </View>
    </Pressable>
  );
}

/** A row that holds its own control, such as a small text field: on the right, or below when both do not fit. */
export function ControlRow({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  const { p } = useHoldTheme();
  return (
    <View style={styles.row}>
      <Icon name={icon} size={22} color={p.accent} />
      <View style={styles.pair}>
        <Text style={[styles.label, styles.pairLabel, { color: p.ink }]}>{label}</Text>
        {children}
      </View>
    </View>
  );
}

/** Padding for controls placed inside a Group. */
export function GroupBody({ children }: { children: ReactNode }) {
  return <View style={styles.inner}>{children}</View>;
}

const styles = StyleSheet.create({
  block: { marginBottom: space.l },
  group: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.card, overflow: 'hidden' },
  hairline: { height: StyleSheet.hairlineWidth, marginStart: 50 },
  hairlinePlain: { marginStart: space.l },
  caption: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.s, marginHorizontal: space.l },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.l, paddingVertical: space.s + 2 },
  text: { flex: 1, gap: 1 },
  label: { fontFamily: fonts.body, fontSize: 17, lineHeight: 23, fontWeight: '500' },
  pair: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.m, rowGap: space.xs },
  pairLabel: { flexShrink: 1 },
  detail: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
  value: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, flexShrink: 1 },
  inner: { paddingHorizontal: space.l, paddingVertical: space.xs },
});
