import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import type { ServiceLabel } from '../domain/index.ts';
import { hapticSelection } from './haptics';
import { MIN_TARGET, RADIUS, tintAt, useUnitTheme } from './theme';

export interface ServiceRailProps {
  readonly labels: readonly ServiceLabel[];
  /** The code being timed right now, if any. */
  readonly runningCode: string | null;
  /** Untimed codes already added to this session. */
  readonly addedCodes: readonly string[];
  readonly disabled: boolean;
  readonly tintOfCode: (code: string) => number | null;
  readonly onPick: (label: ServiceLabel) => void;
}

/** The user's own service labels as fully rounded 48pt pills. A timed pill starts timing; an untimed pill is counted once. */
export function ServiceRail({ labels, runningCode, addedCodes, disabled, tintOfCode, onPick }: ServiceRailProps) {
  const { p } = useUnitTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Services" style={styles.rail}>
      {labels.map((l) => {
        const on = l.timed ? runningCode === l.code : addedCodes.includes(l.code);
        const tint = tintOfCode(l.code);
        const fg = on ? p.onAccent : p.ink;
        return (
          <Pressable
            key={l.id}
            accessibilityRole="radio"
            accessibilityLabel={l.timed ? `${l.code}, timed` : `${l.code}, untimed, counts once`}
            accessibilityHint={l.timed ? 'Starts timing this service' : 'Adds this service to the session'}
            accessibilityState={{ checked: on, disabled }}
            disabled={disabled}
            onPress={() => { if (!on) hapticSelection(); onPick(l); }}
            style={({ pressed }) => [styles.pill, {
              backgroundColor: on ? p.accent : p.panel, borderColor: on ? p.accent : p.rule, opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
            }]}
          >
            {tint !== null && !on ? <View style={[styles.swatch, { backgroundColor: tintAt(p, tint) }]} /> : null}
            <Icon name={l.timed ? (on ? 'timer' : 'play') : (on ? 'done' : 'add')} size={18} color={fg} weight="semibold" />
            <Text style={[styles.text, { color: fg }]}>{l.code}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  rail: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  pill: { minHeight: Math.max(48, MIN_TARGET), borderRadius: RADIUS.pill, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 18 },
  text: { fontSize: 15, fontWeight: '700' },
  swatch: { width: 10, height: 10, borderRadius: 5 },
});
