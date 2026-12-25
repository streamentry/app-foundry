import type { ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { Paint } from './paint.ts';
import { TARGET, usePaint, useTallText } from './style.ts';
import { Txt } from './Txt.tsx';

type Look = 'hazard' | 'outline' | 'late';
type ButtonProps = {
  label: string;
  icon: IconName;
  onPress: () => void;
  look?: Look;
  /** What a screen reader says when the label alone would not be enough. */
  spoken?: string;
  disabled?: boolean;
  /** Takes the room that is left in a row. */
  wide?: boolean;
};

const LOOKS: Readonly<Record<Look, { text: keyof Paint; edge: keyof Paint; height: number }>> = {
  hazard: { text: 'onfill', edge: 'onfill', height: 56 },
  outline: { text: 'ink', edge: 'dim', height: TARGET },
  late: { text: 'late', edge: 'late', height: TARGET },
};

export function PushButton({
  label,
  icon,
  onPress,
  look = 'outline',
  spoken,
  disabled = false,
  wide = false,
}: ButtonProps) {
  const paint = usePaint();
  const { text, edge, height } = LOOKS[look];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flexGrow: wide ? 1 : 0,
        flexShrink: 1,
        minHeight: height,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: look === 'hazard' ? 2 : 1.5,
        borderColor: paint[edge],
        backgroundColor: look === 'hazard' ? paint.hazard : paint.tag,
        opacity: disabled ? 0.45 : pressed ? 0.7 : 1,
      })}
    >
      <Icon name={icon} size={20} weight="semibold" color={paint[text]} />
      <Txt kind="strong" tone={text} style={{ flexShrink: 1, textAlign: 'center' }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Symbol only, for what everybody knows: gear, pencil, share. `label` is what a screen reader says. */
export function IconButton({
  icon,
  label,
  onPress,
  tone = 'ink',
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  tone?: keyof Paint;
}) {
  const paint = usePaint();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        width: TARGET,
        height: TARGET,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon name={icon} size={23} weight="semibold" color={paint[tone]} />
    </Pressable>
  );
}

type Option<T> = { readonly value: T; readonly label: string; readonly spoken?: string };
/** One of a few. The chosen one is dark and carries a check, so it does not depend on color. */
export function PickRow<T extends string | number | null>({
  label,
  options,
  chosen,
  onPick,
}: {
  label: string;
  options: readonly Option<T>[];
  chosen: T | undefined;
  onPick: (value: T) => void;
}) {
  const paint = usePaint();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
    >
      {options.map(({ value, label: text, spoken }) => {
        const on = value === chosen;
        return (
          <Pressable
            key={String(value)}
            accessibilityRole="radio"
            accessibilityLabel={spoken ?? text}
            accessibilityState={{ checked: on }}
            onPress={() => onPick(value)}
            style={({ pressed }) => ({
              minHeight: TARGET,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 8,
              borderWidth: 1.5,
              borderColor: on ? paint.ink : paint.dim,
              backgroundColor: on ? paint.ink : paint.tag,
              opacity: pressed ? 0.7 : 1,
            })}
          >
            {on ? <Icon name="check" size={15} weight="bold" color={paint.tag} /> : null}
            <Txt kind="strong" tone={on ? 'tag' : 'ink'} style={{ flexShrink: 1 }}>
              {text}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A line that opens a page or a dialog. */
export function RowButton({
  icon,
  title,
  detail,
  onPress,
  trailing,
  spokenSum,
}: {
  icon: IconName;
  title: string;
  detail?: string;
  onPress: () => void;
  trailing?: ReactNode;
  /** What `trailing` shows, for screen readers. */
  spokenSum?: string;
}) {
  const paint = usePaint();
  const tall = useTallText();
  const row: ViewStyle = {
    minHeight: 60,
    flexDirection: tall ? 'column' : 'row',
    alignItems: tall ? 'flex-start' : 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: paint.line,
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, spokenSum, detail].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [row, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Icon name={icon} size={22} color={paint.dim} />
      <View style={{ flex: tall ? undefined : 1 }}>
        <Txt kind="strong">{title}</Txt>
        {detail === undefined ? null : (
          <Txt kind="small" tone="dim">
            {detail}
          </Txt>
        )}
      </View>
      {trailing}
      <Icon name="chevronRight" size={15} color={paint.dim} />
    </Pressable>
  );
}
