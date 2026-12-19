import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { hapticSelection } from './haptics';
import { display, numeric, type Tone } from './theme';

export function Section({ t, title, children }: { t: Tone; title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>{title.toUpperCase()}</Text>
      {children}
    </View>
  );
}

interface ChipProps { t: Tone; label: string; icon?: IconName; selected: boolean; onPress: () => void }
/** A selectable choice. Selected = filled accent plus the label; unselected = outline. */
export function Chip({ t, label, icon, selected, onPress }: ChipProps) {
  const fg = selected ? t.onAccent : t.ink;
  return (
    <Pressable
      onPress={() => { hapticSelection(); onPress(); }} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected }}
      style={{
        minHeight: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 8,
        backgroundColor: selected ? t.accent : t.card, borderWidth: 1, borderColor: selected ? t.accent : t.line,
      }}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Text style={{ color: fg, fontSize: 15, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

interface StepperProps { t: Tone; value: number; min: number; max: number; text: string; spoken: string; onChange: (n: number) => void }
/** Minus / value / plus with 48pt buttons. The value text is the spoken value too. */
export function Stepper({ t, value, min, max, text, spoken, onChange }: StepperProps) {
  const btn = (name: IconName, delta: number, label: string, off: boolean) => (
    <Pressable
      onPress={() => { hapticSelection(); onChange(value + delta); }} disabled={off} accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.okTint : t.card, borderWidth: 1, borderColor: t.line, opacity: off ? 0.4 : 1 })}
    >
      <Icon name={name} size={20} color={t.accent} />
    </Pressable>
  );
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel={spoken} accessibilityValue={{ min, max, now: value, text }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {btn('decrement', -1, `Less: ${spoken}`, value <= min)}
      <Text maxFontSizeMultiplier={1.6} numberOfLines={1} adjustsFontSizeToFit style={{ minWidth: 132, textAlign: 'center', color: t.ink, fontSize: 20, fontWeight: '700', ...numeric }}>{text}</Text>
      {btn('increment', 1, `More: ${spoken}`, value >= max)}
    </View>
  );
}

interface ButtonProps { t: Tone; label: string; icon: IconName; onPress: () => void; disabled?: boolean; quiet?: boolean }
/** Primary action: icon plus a one-to-three-word label. */
export function Button({ t, label, icon, onPress, disabled = false, quiet = false }: ButtonProps) {
  const fg = quiet ? t.accent : t.onAccent;
  return (
    <Pressable
      onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      style={({ pressed }) => ({
        minHeight: 52, borderRadius: 26, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        backgroundColor: quiet ? (pressed ? t.okTint : t.card) : t.accent, borderWidth: quiet ? 1 : 0, borderColor: t.line,
        opacity: disabled ? 0.5 : pressed ? 0.9 : 1,
      })}
    >
      <Icon name={icon} size={20} color={fg} />
      <Text style={{ color: fg, fontSize: 17, fontWeight: '700', fontFamily: display }}>{label}</Text>
    </Pressable>
  );
}

/** A round icon-only control with a spoken label and a 48pt target. */
export function RoundButton({ t, icon, label, onPress, fill = false, disabled = false }: { t: Tone; icon: IconName; label: string; onPress: () => void; fill?: boolean; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}
      style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: fill ? t.accent : pressed ? t.okTint : 'transparent', opacity: pressed ? 0.85 : 1 })}
    >
      <Icon name={icon} size={fill ? 22 : 24} color={fill ? t.onAccent : t.accent} />
    </Pressable>
  );
}

/** Keeps content in a readable column on tablets. */
export const COLUMN = { width: '100%', maxWidth: 640, alignSelf: 'center' } as const;
