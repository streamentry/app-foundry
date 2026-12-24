import type { ReactNode } from 'react';
import {
  Pressable,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import type { IconName } from '@foundry/icons';
import { tick } from '../haptics.ts';
import { CORNER, TARGET, usePaint } from './theme.ts';
import { Glyph, Text, Title } from './type.tsx';

/** A sheet of the ledger lying on the paper: ruled edge, square corners, no shadow. */
export function Sheet({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = usePaint();
  return (
    <View
      style={[
        {
          backgroundColor: p.sheet,
          borderColor: p.rule,
          borderWidth: 1,
          borderRadius: CORNER,
          paddingHorizontal: 14,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** A small heading over a group, set wide like a column head. */
export function ColumnHead({ children }: { children: string }) {
  const p = usePaint();
  return (
    <Text
      accessibilityRole="header"
      style={{
        color: p.faded,
        fontSize: 13,
        fontWeight: '700',
        letterSpacing: 1.2,
        textTransform: 'uppercase',
      }}
    >
      {children}
    </Text>
  );
}

/** The one filled button of a screen. */
export function MainAction({
  label,
  icon,
  onPress,
  disabled,
  spoken,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  spoken?: string;
}) {
  const p = usePaint();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({
        minHeight: 58,
        borderRadius: CORNER,
        backgroundColor: p.leaf,
        opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 18,
        paddingVertical: 10,
      })}
    >
      <Glyph name={icon} size={22} color={p.onLeaf} weight="semibold" />
      <Text style={{ color: p.onLeaf, fontSize: 19, fontWeight: '700' }}>{label}</Text>
    </Pressable>
  );
}

/** A second-rank button: outlined, never filled. `danger` is for deleting. */
export function QuietAction({
  label,
  icon,
  onPress,
  disabled,
  danger,
  spoken,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  danger?: boolean;
  spoken?: string;
}) {
  const p = usePaint();
  const color = danger ? p.cull : p.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({
        minHeight: TARGET,
        borderRadius: CORNER,
        borderWidth: 1.5,
        borderColor: color,
        backgroundColor: pressed ? p.press : 'transparent',
        opacity: disabled ? 0.4 : 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 8,
      })}
    >
      <Glyph name={icon} size={18} color={color} />
      <Text style={{ color, fontSize: 16, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

/** An icon alone, for actions everyone knows. `label` is what a screen reader says. */
export function IconButton({
  icon,
  label,
  onPress,
  color,
  disabled,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  color?: string;
  disabled?: boolean;
}) {
  const p = usePaint();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      hitSlop={4}
      style={({ pressed }) => ({
        width: TARGET,
        height: TARGET,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: CORNER,
        backgroundColor: pressed ? p.press : 'transparent',
        opacity: disabled ? 0.35 : 1,
      })}
    >
      <Glyph name={icon} size={22} color={color ?? p.ink} />
    </Pressable>
  );
}

export interface Choice<T> {
  readonly value: T;
  readonly label: string;
  readonly icon?: IconName;
  /** Said instead of the label, when the label is short for something. */
  readonly spoken?: string;
}

/**
 * One choice out of a few, as cut tags in a row that wraps. The chosen tag is filled with leaf wash and carries a
 * check, so the choice does not depend on colour.
 */
export function TagRow<T extends string | number>({
  name,
  choices,
  value,
  onChange,
  trailing,
}: {
  name: string;
  choices: readonly Choice<T>[];
  value: T | null;
  onChange: (v: T) => void;
  trailing?: ReactNode;
}) {
  const p = usePaint();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={name}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}
    >
      {choices.map((c) => {
        const on = c.value === value;
        return (
          <Pressable
            key={String(c.value)}
            onPress={() => {
              if (!on) tick();
              onChange(c.value);
            }}
            accessibilityRole="radio"
            accessibilityLabel={c.spoken ?? c.label}
            accessibilityState={{ selected: on, checked: on }}
            style={({ pressed }) => ({
              minHeight: TARGET,
              minWidth: TARGET,
              paddingHorizontal: 12,
              borderRadius: CORNER,
              borderWidth: on ? 2 : 1,
              borderColor: on ? p.leaf : p.rule,
              backgroundColor: on ? p.leafWash : pressed ? p.press : p.sheet,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            })}
          >
            {on ? (
              <Glyph name="check" size={15} color={p.leaf} weight="bold" />
            ) : c.icon ? (
              <Glyph name={c.icon} size={15} color={p.faded} />
            ) : null}
            <Text style={{ color: p.ink, fontSize: 16, fontWeight: on ? '700' : '500' }}>
              {c.label}
            </Text>
          </Pressable>
        );
      })}
      {trailing}
    </View>
  );
}

/** A whole number moved one step at a time. */
export function Stepper({
  name,
  value,
  min,
  max,
  onChange,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  const p = usePaint();
  const step = (by: number): void => {
    const next = Math.min(max, Math.max(min, value + by));
    if (next !== value) {
      tick();
      onChange(next);
    }
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={name}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: p.rule,
        borderRadius: CORNER,
        backgroundColor: p.sheet,
      }}
    >
      <IconButton
        icon="decrement"
        label={`Fewer ${name}`}
        onPress={() => step(-1)}
        disabled={value <= min}
      />
      <Text
        style={{
          minWidth: 34,
          textAlign: 'center',
          color: p.ink,
          fontSize: 19,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
        }}
      >
        {value}
      </Text>
      <IconButton
        icon="increment"
        label={`More ${name}`}
        onPress={() => step(1)}
        disabled={value >= max}
      />
    </View>
  );
}

/** A status that reads without colour: a symbol and a word on a wash. */
export function Mark({
  tone,
  icon,
  children,
}: {
  tone: 'leaf' | 'tag' | 'cull';
  icon: IconName;
  children: string;
}) {
  const p = usePaint();
  const wash = tone === 'leaf' ? p.leafWash : tone === 'tag' ? p.tagWash : p.cullWash;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 5,
        backgroundColor: wash,
        borderRadius: CORNER,
        paddingHorizontal: 8,
        paddingVertical: 4,
      }}
    >
      <Glyph name={icon} size={14} color={p[tone]} weight="semibold" />
      <Text style={{ color: p.ink, fontSize: 14, fontWeight: '600' }}>{children}</Text>
    </View>
  );
}

/** Nothing here yet: a symbol, one line, one hint and the way forward. */
export function Empty({
  icon,
  title,
  hint,
  children,
}: {
  icon: IconName;
  title: string;
  hint: string;
  children?: ReactNode;
}) {
  const p = usePaint();
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 12 }}>
      <Glyph name={icon} size={52} color={p.soil} weight="light" />
      <Title size={22} color={p.ink} style={{ textAlign: 'center' }}>
        {title}
      </Title>
      <Text style={{ color: p.faded, fontSize: 16, textAlign: 'center' }}>{hint}</Text>
      {children ? <View style={{ alignSelf: 'stretch', marginTop: 8 }}>{children}</View> : null}
    </View>
  );
}

/** The same inside a section that already has its heading: a symbol, one line and, where there is one, the way forward. */
export function Hint({
  icon,
  children,
  action,
}: {
  icon: IconName;
  children: string;
  action?: ReactNode;
}) {
  const p = usePaint();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 12,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: p.rule,
        borderRadius: CORNER,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <Glyph name={icon} size={26} color={p.soil} weight="light" />
      <Text style={{ flex: 1, minWidth: 140, color: p.faded, fontSize: 16 }}>{children}</Text>
      {action}
    </View>
  );
}

/** A typed value with its label above and, where there is one, its unit after. */
export function Field({
  label,
  unit,
  ...input
}: TextInputProps & { label: string; unit?: string }) {
  const p = usePaint();
  return (
    <View style={{ gap: 6 }}>
      <ColumnHead>{label}</ColumnHead>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <TextInput
          accessibilityLabel={unit ? `${label}, ${unit}` : label}
          placeholderTextColor={p.faded}
          {...input}
          style={{
            flex: 1,
            minHeight: 52,
            borderWidth: 1,
            borderColor: p.rule,
            borderRadius: CORNER,
            backgroundColor: p.sheet,
            color: p.ink,
            fontSize: 18,
            paddingHorizontal: 12,
            textAlign: 'auto',
          }}
        />
        {unit ? <Text style={{ color: p.faded, fontSize: 17, minWidth: 28 }}>{unit}</Text> : null}
      </View>
    </View>
  );
}

/** One ruled line of a list: a leading symbol, up to two lines, a figure at the end. */
export function Line({
  icon,
  title,
  note,
  end,
  onPress,
  last,
  spoken,
  disabled,
}: {
  icon: IconName;
  title: string;
  note?: string;
  end?: ReactNode;
  onPress?: () => void;
  last?: boolean;
  spoken?: string;
  /** An action that cannot be used right now: dimmed, and announced as unavailable. */
  disabled?: boolean;
}) {
  const p = usePaint();
  const body = (
    <>
      <Glyph name={icon} size={19} color={p.soil} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={{ color: p.ink, fontSize: 17, fontWeight: '600' }}>
          {title}
        </Text>
        {note ? (
          <Text numberOfLines={1} style={{ color: p.faded, fontSize: 14 }}>
            {note}
          </Text>
        ) : null}
      </View>
      {end}
      {onPress ? <Glyph name="chevronRight" size={14} color={p.faded} /> : null}
    </>
  );
  const frame = {
    minHeight: 56,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: last ? 0 : 1,
    borderColor: p.rule,
  };
  if (!onPress) return <View style={frame}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [
        frame,
        { backgroundColor: pressed ? p.press : 'transparent', opacity: disabled ? 0.4 : 1 },
      ]}
    >
      {body}
    </Pressable>
  );
}
