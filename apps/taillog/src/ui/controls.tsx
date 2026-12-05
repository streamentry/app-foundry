import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { hapticSelection } from './haptics';
import { formStyles, Body } from './components';
import { MIN_TARGET, radius, space, useTailTheme } from './theme';

/** Single choice shown as radio chips. */
export function Choice<T extends string>({ label, options, value, onChange, labels, help }: {
  label: string; options: readonly T[]; value: T; onChange: (v: T) => void; labels: Readonly<Record<T, string>>; help?: string;
}) {
  const { p } = useTailTheme();
  return (
    <View style={formStyles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[formStyles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o === value;
          return (
            <Pressable
              key={o}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o);
              }}
              style={[formStyles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}
            >
              <Text style={[formStyles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {help ? <Text style={[formStyles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** One checkable row of a multi-select list. The state is announced and also written as a box glyph and word. */
export function CheckRow({ label, detail, checked, onToggle }: { label: string; detail?: string; checked: boolean; onToggle: () => void }) {
  const { p } = useTailTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={detail ? `${label}. ${detail}` : label}
      accessibilityState={{ checked }}
      onPress={() => {
        hapticSelection();
        onToggle();
      }}
      style={[styles.check, { borderColor: checked ? p.accent : p.rule, backgroundColor: p.panel }]}
    >
      <View style={[styles.box, { borderColor: checked ? p.accent : p.muted, backgroundColor: checked ? p.accent : 'transparent' }]}>
        {checked ? <Text style={[styles.tick, { color: p.onAccent }]}>✓</Text> : null}
      </View>
      <View style={styles.checkText}>
        <Text style={[styles.checkLabel, { color: p.ink }]}>{label}</Text>
        {detail ? <Text style={[styles.checkDetail, { color: p.muted }]}>{detail}</Text> : null}
      </View>
      <Text style={[styles.checkWord, { color: checked ? p.accent : p.muted }]}>{checked ? 'Selected' : 'Not selected'}</Text>
    </Pressable>
  );
}

/** A labelled on/off switch row with an explanation. */
export function ToggleRow({ label, help, value, onChange, disabled = false }: {
  label: string; help?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean;
}) {
  const { p } = useTailTheme();
  return (
    <View style={formStyles.field}>
      <View style={[styles.toggle, { borderColor: p.rule }]}>
        <Text style={[styles.toggleText, { color: p.ink }]}>{label}</Text>
        <Switch
          accessibilityLabel={label}
          value={value}
          disabled={disabled}
          onValueChange={(v) => {
            hapticSelection();
            onChange(v);
          }}
          trackColor={{ true: p.accent, false: p.rule }}
        />
      </View>
      {help ? <Body muted>{help}</Body> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  check: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: MIN_TARGET + 8, borderWidth: 1, borderRadius: radius, padding: space.m, marginBottom: space.s },
  box: { width: 26, height: 26, borderWidth: 2, borderRadius: 6, alignItems: 'center', justifyContent: 'center' },
  tick: { fontSize: 16, fontWeight: '800' },
  checkText: { flex: 1 },
  checkLabel: { fontSize: 16, fontWeight: '700', lineHeight: 21 },
  checkDetail: { fontSize: 14, lineHeight: 19, marginTop: 2 },
  checkWord: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, maxWidth: 84, textAlign: 'right' },
  toggle: { minHeight: MIN_TARGET + 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, gap: space.m },
  toggleText: { flex: 1, fontSize: 17 },
});
