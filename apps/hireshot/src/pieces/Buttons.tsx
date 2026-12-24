import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { CORNER, TOUCH, useTint } from './look.ts';
import { Say } from './Say.tsx';
import type { Tint } from './tint.ts';

type ButtonProps = {
  label: string;
  icon: IconName;
  onPress: () => void;
  /** The whole meaning, for a screen reader. */
  spoken?: string;
  busy?: boolean;
  tone?: keyof Tint;
  style?: StyleProp<ViewStyle>;
};

/** The one thing to do next. At most one on a page. */
export function MainButton({ label, icon, onPress, spoken, busy = false, style }: ButtonProps) {
  const tint = useTint();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 56,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
          paddingHorizontal: 20,
          paddingVertical: 10,
          borderRadius: CORNER,
          backgroundColor: tint.fill,
          opacity: pressed || busy ? 0.6 : 1,
        },
        style,
      ]}
    >
      <Icon name={icon} size={22} color={tint.onfill} weight="semibold" />
      <Say kind="strong" tone="onfill" style={{ fontSize: 18, flexShrink: 1 }}>
        {label}
      </Say>
    </Pressable>
  );
}

/** Everything else that can be done: no fill and no box, an icon and a word. */
export function LineButton({
  label,
  icon,
  onPress,
  spoken,
  busy = false,
  tone = 'ink',
  style,
}: ButtonProps) {
  const tint = useTint();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: busy, busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: TOUCH,
          minWidth: TOUCH,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          opacity: pressed || busy ? 0.5 : 1,
        },
        style,
      ]}
    >
      <Icon name={icon} size={20} color={tint[tone]} />
      <Say kind="strong" tone={tone} style={{ flexShrink: 1 }}>
        {label}
      </Say>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  color,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
}) {
  const tint = useTint();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TOUCH,
        height: TOUCH,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.5 : 1,
      })}
    >
      <Icon name={icon} size={24} color={color ?? tint.ink} />
    </Pressable>
  );
}

/** One of several. The chosen one is filled and carries a check, so that it does not depend on color. */
export function PickChip({
  label,
  picked,
  onPress,
  role = 'radio',
  icon,
}: {
  label: string;
  picked: boolean;
  onPress: () => void;
  role?: 'radio' | 'checkbox' | 'button';
  icon?: IconName;
}) {
  const tint = useTint();
  const ink = picked ? tint.onfill : tint.ink;
  const shown = picked ? 'check' : icon;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityState={role === 'button' ? undefined : { checked: picked }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: TOUCH,
        minWidth: TOUCH,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 14,
        paddingVertical: 6,
        borderRadius: CORNER,
        borderWidth: 1,
        borderColor: picked ? tint.fill : tint.edge,
        backgroundColor: picked ? tint.fill : tint.sheet,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {shown ? <Icon name={shown} size={16} color={ink} weight="semibold" /> : null}
      <Say style={{ color: ink, flexShrink: 1 }}>{label}</Say>
    </Pressable>
  );
}

export function ChipRow({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {children}
    </View>
  );
}
