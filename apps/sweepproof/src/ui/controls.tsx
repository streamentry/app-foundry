import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { hapticSelection } from './haptics';
import { fonts, MIN_TARGET, PANEL_RADIUS, space, tabular, useSweepTheme } from './theme';
import { hasWeekday } from '../domain/index.ts';
import { weekdayName } from './format';

export function Button({ label, onPress, kind = 'primary', disabled = false, hint, icon, accessibilityLabel }: {
  label: string; onPress: () => void; kind?: 'primary' | 'quiet' | 'danger'; disabled?: boolean; hint?: string;
  icon?: IconName; accessibilityLabel?: string;
}) {
  const { p } = useSweepTheme();
  const bg = kind === 'primary' ? p.accent : 'transparent';
  const fg = kind === 'primary' ? p.onAccent : kind === 'danger' ? p.missed : p.ink;
  const border = kind === 'primary' ? p.accent : kind === 'danger' ? p.missed : p.rule;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, borderColor: border, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}
    >
      {icon ? <Icon name={icon} size={20} color={fg} weight="semibold" /> : null}
      <Text style={[styles.buttonText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

/** Icon-only 48pt control for universal actions. Always carries a spoken label. */
export function IconButton({ icon, label, onPress, hint, disabled = false, tone = 'accent', well = true }: {
  icon: IconName; label: string; onPress: () => void; hint?: string; disabled?: boolean; tone?: 'accent' | 'danger'; well?: boolean;
}) {
  const { p } = useSweepTheme();
  const color = tone === 'danger' ? p.missed : p.accent;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconButton, { backgroundColor: well ? (pressed ? p.rule : p.well) : 'transparent', opacity: disabled ? 0.45 : pressed && !well ? 0.6 : 1 }]}
    >
      <Icon name={icon} size={22} color={color} weight="semibold" />
    </Pressable>
  );
}

export function Field({ label, help, error, ...input }: TextInputProps & { label: string; help?: string; error?: string | null }) {
  const { p } = useSweepTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={help}
        placeholderTextColor={p.muted}
        style={[styles.input, { color: p.ink, backgroundColor: p.panel, borderColor: error ? p.missed : p.rule }, input.multiline ? styles.multiline : null]}
        {...input}
      />
      {error ? <Text accessibilityLiveRegion="polite" style={[styles.help, { color: p.missed }]}>{error}</Text>
        : help ? <Text style={[styles.help, { color: p.muted }]}>{help}</Text> : null}
    </View>
  );
}

/** Single choice as chips. Wraps onto several lines at large text sizes. */
export function Choice<T extends string | number>({ label, options, value, onChange, labels }: {
  label: string; options: readonly T[]; value: T | null; onChange: (v: T) => void; labels: Readonly<Record<T, string>>;
}) {
  const { p } = useSweepTheme();
  return (
    <View style={styles.field} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
      <View style={styles.chips}>
        {options.map((o) => {
          const on = o === value;
          return (
            <Pressable
              key={String(o)}
              accessibilityRole="radio"
              accessibilityLabel={labels[o]}
              accessibilityState={{ checked: on }}
              onPress={() => {
                if (!on) hapticSelection();
                onChange(o);
              }}
              style={[styles.chip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}
            >
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{labels[o]}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Seven weekday toggles in the user's week order, with locale names. */
export function WeekdayToggles({ mask, order, onToggle }: { mask: number; order: readonly number[]; onToggle: (weekday: number) => void }) {
  const { p } = useSweepTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.label, { color: p.ink }]}>Expected days</Text>
      <View style={styles.chips}>
        {order.map((d) => {
          const on = hasWeekday(mask, d);
          return (
            <Pressable
              key={d}
              accessibilityRole="checkbox"
              accessibilityLabel={weekdayName(d, 'long')}
              accessibilityState={{ checked: on }}
              onPress={() => { hapticSelection(); onToggle(d); }}
              style={[styles.dayChip, { borderColor: on ? p.accent : p.rule, backgroundColor: on ? p.accent : p.panel }]}
            >
              <Text style={[styles.chipText, { color: on ? p.onAccent : p.ink }]}>{weekdayName(d)}</Text>
              <Icon name={on ? 'done' : 'todo'} size={14} color={on ? p.onAccent : p.muted} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: MIN_TARGET + 8, borderRadius: PANEL_RADIUS, borderWidth: 1.5, flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.l, marginTop: space.s },
  buttonText: { fontFamily: fonts.heading, fontSize: 17, fontWeight: '700' },
  iconButton: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  field: { marginBottom: space.l },
  label: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginBottom: space.s },
  input: { minHeight: MIN_TARGET + 4, borderWidth: 1, borderRadius: 10, paddingHorizontal: space.m, fontSize: 17, fontFamily: fonts.body },
  multiline: { minHeight: 96, paddingTop: space.m, textAlignVertical: 'top' },
  help: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, marginTop: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  chip: { minHeight: MIN_TARGET, justifyContent: 'center', paddingHorizontal: space.m, borderWidth: 1, borderRadius: 10 },
  dayChip: { minHeight: MIN_TARGET + 8, minWidth: MIN_TARGET + 12, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: space.s, borderWidth: 1, borderRadius: 10 },
  chipText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600', ...tabular },
});
