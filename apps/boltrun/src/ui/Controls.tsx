import type { ReactNode } from 'react';
import { Pressable, Switch, TextInput, View, type TextInputProps } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { REACH, useColors } from './looks.ts';
import { Print } from './Print.tsx';

/** Square corners everywhere: cloth is cut square. */
const CORNER = 2;

type ButtonProps = {
  readonly label: string;
  readonly icon: IconName;
  /** For a screen reader, when the label alone says too little. */
  readonly spoken?: string;
  readonly onPress: () => void;
  readonly off?: boolean;
};

/** The one filled button of a page, in tape yellow. */
export function TapeButton({ label, icon, spoken, onPress, off = false }: ButtonProps) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 54,
        flexGrow: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 20,
        paddingVertical: 12,
        borderRadius: CORNER,
        backgroundColor: colors.tape,
        opacity: off ? 0.45 : pressed ? 0.8 : 1,
      })}
    >
      <Icon name={icon} size={20} color={colors.ontape} weight="semibold" />
      <Print as="press" tone="ontape">
        {label}
      </Print>
    </Pressable>
  );
}

/** Everything else that is worth a word: symbol and label, no box. */
export function ChalkButton({
  label,
  icon,
  spoken,
  onPress,
  off = false,
  tone = 'link',
}: ButtonProps & { readonly tone?: 'link' | 'stop' }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: REACH,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingEnd: 14,
        paddingVertical: 8,
        opacity: off ? 0.45 : pressed ? 0.55 : 1,
      })}
    >
      <Icon name={icon} size={19} color={colors[tone]} />
      <Print as="press" tone={tone}>
        {label}
      </Print>
    </Pressable>
  );
}

/** A symbol everybody knows, with its name for screen readers. */
export function IconButton({
  icon,
  label,
  onPress,
  off = false,
  tone = 'link',
}: Omit<ButtonProps, 'spoken'> & { readonly tone?: 'link' | 'stop' }) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        width: REACH,
        height: REACH,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: CORNER,
        backgroundColor: pressed ? colors.line : 'transparent',
        opacity: off ? 0.35 : 1,
      })}
    >
      <Icon name={icon} size={23} color={colors[tone]} />
    </Pressable>
  );
}

export type Option<T extends string> = {
  readonly value: T;
  readonly label: string;
  readonly spoken?: string;
  readonly mark?: ReactNode;
};
/** One of a few. The chosen one lies on tape and carries a check, so it is not told by its color alone. */
export function Choices<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  readonly name: string;
  readonly options: readonly Option<T>[];
  readonly value: T | null;
  readonly onChange: (value: T) => void;
}) {
  const colors = useColors();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={name}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
    >
      {options.map((o) => {
        const chosen = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.spoken ?? o.label}
            accessibilityState={{ checked: chosen }}
            onPress={() => onChange(o.value)}
            style={{
              minHeight: REACH,
              minWidth: REACH,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 7,
              paddingHorizontal: 13,
              paddingVertical: 8,
              borderRadius: CORNER,
              borderWidth: 1,
              borderColor: chosen ? colors.ontape : colors.chalk,
              backgroundColor: chosen ? colors.tape : colors.cloth,
            }}
          >
            {chosen ? <Icon name="check" size={15} color={colors.ontape} /> : o.mark}
            <Print tone={chosen ? 'ontape' : 'ink'}>{o.label}</Print>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A line with a switch. The whole line answers to a touch. */
export function SwitchLine({
  words: [title, note],
  icon,
  on,
  off = false,
  onChange,
}: {
  readonly words: readonly [title: string, note: string];
  readonly icon: IconName;
  readonly on: boolean;
  readonly off?: boolean;
  readonly onChange: (on: boolean) => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={note}
      accessibilityState={{ checked: on, disabled: off }}
      disabled={off}
      onPress={() => onChange(!on)}
      style={{
        minHeight: 60,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 8,
        opacity: off ? 0.55 : 1,
      }}
    >
      <Icon name={icon} size={21} color={colors.chalk} />
      <View style={{ flex: 1 }}>
        <Print as="name">{title}</Print>
        <Print as="fine" tone="chalk">
          {note}
        </Print>
      </View>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Switch
          value={on}
          disabled={off}
          trackColor={{ true: colors.tape, false: colors.line }}
          thumbColor={colors.cloth}
          ios_backgroundColor={colors.line}
        />
      </View>
    </Pressable>
  );
}

export function Steps({
  name,
  value,
  less,
  more,
  onLess,
  onMore,
}: {
  readonly name: string;
  readonly value: string;
  readonly less: string;
  readonly more: string;
  readonly onLess: (() => void) | null;
  readonly onMore: (() => void) | null;
}) {
  return (
    <View
      style={{
        minHeight: 60,
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 6,
      }}
    >
      <Print as="name" grow>
        {name}
      </Print>
      <IconButton icon="decrement" label={less} off={!onLess} onPress={() => onLess?.()} />
      <View
        accessible
        accessibilityLiveRegion="polite"
        style={{ minWidth: 52, alignItems: 'center' }}
      >
        <Print as="section">{value}</Print>
      </View>
      <IconButton icon="increment" label={more} off={!onMore} onPress={() => onMore?.()} />
    </View>
  );
}

/** For names and notes, the only things that need a keyboard. */
export function WordField({
  label,
  icon,
  ...input
}: Omit<TextInputProps, 'style' | 'accessibilityLabel' | 'placeholderTextColor'> & {
  readonly label: string;
  readonly icon: IconName;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 5 }}>
      <Print as="fine" tone="chalk">
        {label}
      </Print>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingHorizontal: 12,
          borderWidth: 1,
          borderColor: colors.chalk,
          borderRadius: CORNER,
          backgroundColor: colors.cloth,
        }}
      >
        <Icon name={icon} size={18} color={colors.chalk} />
        <TextInput
          {...input}
          accessibilityLabel={label}
          placeholderTextColor={colors.chalk}
          style={{ flex: 1, minHeight: 50, paddingVertical: 12, fontSize: 17, color: colors.ink }}
        />
      </View>
    </View>
  );
}
