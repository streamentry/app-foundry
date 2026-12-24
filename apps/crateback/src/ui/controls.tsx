import type { ReactNode } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { Rule } from './Paper.tsx';
import { Mark, Say, type Tone } from './Say.tsx';
import { CORNER, TOUCH, usePalette } from './theme.ts';

type Press = { readonly onPress: () => void; readonly disabled?: boolean };

/** The one main action of a screen. */
export function StampButton({
  label,
  icon,
  spoken,
  onPress,
  disabled = false,
}: Press & { label: string; icon: IconName; spoken?: string }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 56,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: CORNER,
        backgroundColor: p.action,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        opacity: disabled ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      <Mark name={icon} size={20} tone="paper" />
      <Say kind="name" tone="paper" style={{ flexShrink: 1 }}>
        {label}
      </Say>
    </Pressable>
  );
}

/** Everything that is not the main action. */
export function PlainButton({
  label,
  icon,
  spoken,
  tone = 'ink',
  onPress,
  disabled = false,
}: Press & { label: string; icon: IconName; spoken?: string; tone?: Tone }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: TOUCH,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: CORNER,
        borderWidth: 1,
        borderColor: p.faint,
        backgroundColor: pressed ? p.rule : p.stub,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        opacity: disabled ? 0.45 : 1,
      })}
    >
      <Mark name={icon} tone={tone} />
      <Say tone={tone} style={{ flexShrink: 1, fontWeight: '600' }}>
        {label}
      </Say>
    </Pressable>
  );
}

/** A bare symbol for the actions everyone knows. */
export function IconButton({
  icon,
  label,
  tone = 'ink',
  onPress,
  disabled = false,
}: Press & { icon: IconName; label: string; tone?: Tone }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TOUCH,
        height: TOUCH,
        borderRadius: CORNER,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: pressed ? p.rule : 'transparent',
        opacity: disabled ? 0.45 : 1,
      })}
    >
      <Icon name={icon} size={24} color={p[tone]} weight="semibold" />
    </Pressable>
  );
}

export type Option<T> = { readonly value: T; readonly label: string; readonly spoken?: string };

/** One choice out of a few. The chosen one is filled and ticked, so it does not depend on colour. */
export function PickOne<T extends string | number | null>({
  name,
  options,
  value,
  onPick,
}: {
  name: string;
  options: readonly Option<T>[];
  value: T;
  onPick: (value: T) => void;
}) {
  const p = usePalette();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={name}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.spoken ?? o.label}
            accessibilityState={{ checked: on }}
            onPress={() => onPick(o.value)}
            style={({ pressed }) => ({
              minHeight: TOUCH,
              minWidth: TOUCH,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: CORNER,
              borderWidth: 1,
              borderColor: on ? p.action : p.faint,
              backgroundColor: on ? p.action : pressed ? p.rule : 'transparent',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            })}
          >
            {on ? <Mark name="check" size={14} tone="paper" /> : null}
            <Say tone={on ? 'paper' : 'ink'} style={{ fontWeight: '600', flexShrink: 1 }}>
              {o.label}
            </Say>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A block of a form: a printed head over ruled lines. */
export function Block({
  head,
  note,
  children,
}: {
  head: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <View style={{ gap: 8 }}>
      <Say kind="head" tone="faint" accessibilityRole="header">
        {head}
      </Say>
      {children}
      {note === undefined ? null : (
        <Say kind="small" tone="faint">
          {note}
        </Say>
      )}
    </View>
  );
}

/** One line of a form that opens or does something. */
export function FormLine({
  icon,
  title,
  detail,
  value,
  opens = false,
  onPress,
  disabled = false,
}: Press & { icon: IconName; title: string; detail?: string; value?: string; opens?: boolean }) {
  const p = usePalette();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[title, value, detail].filter(Boolean).join('. ')}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => ({
          minHeight: 56,
          paddingVertical: 10,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          backgroundColor: pressed ? p.rule : 'transparent',
          opacity: disabled ? 0.45 : 1,
        })}
      >
        <Mark name={icon} size={20} tone="faint" />
        <View style={{ flex: 1, gap: 2 }}>
          <Say style={{ fontWeight: '600' }}>{title}</Say>
          {detail === undefined ? null : (
            <Say kind="small" tone="faint">
              {detail}
            </Say>
          )}
        </View>
        {value === undefined ? null : (
          <Say tone="faint" style={{ flexShrink: 1 }}>
            {value}
          </Say>
        )}
        {opens ? <Mark name="chevronRight" size={16} tone="faint" /> : null}
      </Pressable>
      <Rule />
    </>
  );
}

/** A line to write on. The label stays visible; a refusal is read out as it appears. */
export function WriteLine({
  label,
  problem,
  style,
  ...input
}: TextInputProps & { label: string; problem?: string | null }) {
  const p = usePalette();
  return (
    <View style={{ gap: 6 }}>
      <Say kind="head" tone="faint" accessible={false}>
        {label}
      </Say>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={p.faint}
        selectionColor={p.out}
        {...input}
        style={[
          {
            minHeight: 52,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: CORNER,
            borderWidth: 1,
            borderColor: problem ? p.out : p.faint,
            backgroundColor: p.stub,
            color: p.ink,
            fontSize: 18,
          },
          style,
        ]}
      />
      {problem ? (
        <View
          accessibilityLiveRegion="polite"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
        >
          <Mark name="warning" size={16} tone="out" />
          <Say kind="small" tone="out" style={{ flex: 1 }}>
            {problem}
          </Say>
        </View>
      ) : null}
    </View>
  );
}
