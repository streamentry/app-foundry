import { useState, type ReactNode } from 'react';
import { Pressable, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { CORNER, MONO, TALL, useColors } from './look.ts';
import { T } from './T.tsx';

type Press = {
  readonly label: string;
  readonly onPress: () => void;
  /** The longer name for screen readers, when the label alone is not enough. */
  readonly spoken?: string;
  readonly disabled?: boolean;
};

/** `main`: the one filled button of a view. `plain`: outlined. `risk`: outlined, for what cannot be undone. */
export function Button({
  icon,
  label,
  onPress,
  spoken = label,
  disabled = false,
  look = 'plain',
  grow = false,
}: Press & {
  readonly icon: IconName;
  readonly look?: 'main' | 'plain' | 'risk';
  readonly grow?: boolean;
}) {
  const p = useColors();
  const main = look === 'main';
  const color = main ? p.onchalk : look === 'risk' ? p.warn : p.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: TALL,
        flexGrow: grow ? 1 : 0,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: CORNER,
        borderWidth: main ? 0 : 1.5,
        borderColor: color,
        backgroundColor: main ? p.chalk : pressed ? p.press : p.sheet,
        opacity: disabled ? 0.45 : main && pressed ? 0.8 : 1,
      })}
    >
      <Icon name={icon} size={20} color={color} weight="semibold" />
      <T as="strong" style={{ color, flexShrink: 1 }}>
        {label}
      </T>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
}: Press & { readonly icon: IconName }) {
  const p = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: CORNER,
        backgroundColor: pressed ? p.press : 'transparent',
        opacity: disabled ? 0.4 : 1,
      })}
    >
      <Icon name={icon} size={22} color={p.ink} />
    </Pressable>
  );
}

/** One of a few choices. The chosen one has a thick edge and heavier print, not only another ground. */
export function Option({
  label,
  onPress,
  spoken = label,
  chosen,
  lead,
}: Press & { readonly chosen: boolean; readonly lead?: ReactNode }) {
  const p = useColors();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={spoken}
      accessibilityState={{ checked: chosen }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        minWidth: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: chosen ? 11 : 12,
        borderRadius: CORNER,
        borderWidth: chosen ? 2.5 : 1.5,
        borderColor: chosen ? p.ink : p.soft,
        backgroundColor: chosen || pressed ? p.press : p.sheet,
      })}
    >
      {lead}
      {label === '' ? null : <T as={chosen ? 'strong' : 'body'}>{label}</T>}
    </Pressable>
  );
}
export const Options = ({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) => (
  <View
    accessibilityRole="radiogroup"
    accessibilityLabel={label}
    style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
  >
    {children}
  </View>
);

export function Stepper({
  label,
  value,
  least,
  most,
  onChange,
  unset,
}: {
  readonly label: string;
  readonly value: number;
  readonly least: number;
  readonly most: number;
  readonly onChange: (value: number) => void;
  /** What the lowest value is called, when it stands for "not given". */
  readonly unset?: string;
}) {
  const shown = unset !== undefined && value === least ? unset : String(value);
  const move = (by: number): void => {
    const next = value + by;
    if (next >= least && next <= most) onChange(next);
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text: shown }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={{ flexDirection: 'row', alignItems: 'center', flexGrow: 1 }}
    >
      <T as="strong" style={{ flexGrow: 1 }}>
        {label}
      </T>
      <IconButton
        icon="decrement"
        label={`Fewer: ${label}`}
        disabled={value <= least}
        onPress={() => move(-1)}
      />
      <T as="code" style={{ minWidth: 34, textAlign: 'center' }}>
        {shown}
      </T>
      <IconButton
        icon="increment"
        label={`More: ${label}`}
        disabled={value >= most}
        onPress={() => move(1)}
      />
    </View>
  );
}

export function Field({
  label,
  code = false,
  ...rest
}: TextInputProps & { readonly label: string; readonly code?: boolean }) {
  const p = useColors();
  const [here, setHere] = useState(false);
  return (
    <View style={{ gap: 4 }}>
      <T as="small" tone="soft" accessible={false}>
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={p.soft}
        selectionColor={p.chalk}
        {...(code ? { autoCapitalize: 'characters', autoCorrect: false, spellCheck: false } : {})}
        {...rest}
        onFocus={() => setHere(true)}
        onBlur={(e) => {
          setHere(false);
          rest.onBlur?.(e);
        }}
        style={{
          minHeight: TALL,
          paddingHorizontal: 12,
          paddingVertical: 10,
          borderRadius: CORNER,
          borderWidth: here ? 2.5 : 1.5,
          borderColor: here ? p.chalk : p.soft,
          backgroundColor: p.sheet,
          color: p.ink,
          fontSize: code ? 20 : 16,
          fontFamily: code ? MONO : undefined,
          textAlignVertical: rest.multiline === true ? 'top' : 'center',
        }}
      />
    </View>
  );
}

/** A line that leads somewhere or does something: a sign, up to two lines of print, and what is at the end. */
export function Line({
  icon,
  tone = 'ink',
  lead,
  title,
  detail,
  end,
  onPress,
  spoken,
}: {
  readonly icon?: IconName;
  readonly tone?: 'ink' | 'warn' | 'good';
  readonly lead?: ReactNode;
  readonly title: string;
  readonly detail?: string;
  readonly end?: ReactNode;
  readonly onPress?: () => void;
  readonly spoken?: string;
}) {
  const p = useColors();
  const body = (
    <>
      {lead ?? (icon === undefined ? null : <Icon name={icon} size={22} color={p[tone]} />)}
      <View style={{ flex: 1, gap: 2 }}>
        <T as="strong">{title}</T>
        {detail === undefined || detail === '' ? null : (
          <T as="small" tone="soft">
            {detail}
          </T>
        )}
      </View>
      {end}
    </>
  );
  const shape = {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: p.line,
  } as const;
  if (onPress === undefined) return <View style={shape}>{body}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? [title, detail].filter(Boolean).join('. ')}
      onPress={onPress}
      style={({ pressed }) => [shape, { backgroundColor: pressed ? p.press : 'transparent' }]}
    >
      {body}
    </Pressable>
  );
}

export function SwitchLine({
  icon,
  title,
  detail,
  on,
  onChange,
}: {
  readonly icon: IconName;
  readonly title: string;
  readonly detail: string;
  readonly on: boolean;
  readonly onChange: (on: boolean) => void;
}) {
  const p = useColors();
  return (
    <Line
      icon={icon}
      title={title}
      detail={detail}
      end={
        <Switch
          accessibilityLabel={`${title}. ${detail}`}
          value={on}
          onValueChange={onChange}
          trackColor={{ true: p.glass, false: p.line }}
        />
      }
    />
  );
}
