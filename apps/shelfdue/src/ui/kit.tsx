import { useState, type ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  Switch,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { dayNumber, monthShort, type Day } from '../domain/dates.ts';
import type { Need } from '../domain/walk.ts';
import { tick } from '../haptics.ts';
import type { Paint } from './palette.ts';
import { CORNER, TARGET, sides, usePaint } from './theme.ts';
import { Figure, Glyph, Head, Text, Word } from './type.tsx';

/** How each state is shown everywhere: one symbol, one word, one colour. */
export function toneOf(p: Paint, need: Need) {
  if (need === 'pull')
    return { icon: 'refuse' as IconName, word: 'Pull', color: p.pull, wash: p.pullWash };
  if (need === 'final')
    return { icon: 'timer' as IconName, word: 'Final markdown', color: p.mark, wash: p.markWash };
  if (need === 'first')
    return { icon: 'tag' as IconName, word: 'First markdown', color: p.mark, wash: p.markWash };
  return { icon: 'ok' as IconName, word: 'In date', color: p.blue, wash: p.blueWash };
}

/** A scrolling screen on the steel, clear of notches and the home bar. */
export function Screen({ children, gap = 18 }: { children: ReactNode; gap?: number }) {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: p.steel }}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        ...sides(inset),
        paddingTop: 14,
        paddingBottom: 28 + inset.bottom,
        gap,
      }}
    >
      {children}
    </ScrollView>
  );
}

/** A shelf label: white, lying on the steel, with a coloured band down its leading edge when it has a state. */
export function Label({
  children,
  band,
  style,
  grow,
}: {
  children: ReactNode;
  band?: string;
  style?: StyleProp<ViewStyle>;
  /** Shares a row with other labels in equal parts. */
  grow?: boolean;
}) {
  const p = usePaint();
  return (
    <View
      style={{
        backgroundColor: p.label,
        borderRadius: CORNER,
        borderColor: p.rule,
        borderWidth: 1,
        overflow: 'hidden',
        flexDirection: 'row',
        flex: grow ? 1 : undefined,
      }}
    >
      {band ? <View style={{ width: 8, backgroundColor: band }} /> : null}
      <View style={[{ flex: 1, paddingHorizontal: 14 }, style]}>{children}</View>
    </View>
  );
}

/** The marker at the head of a shelf section: ink, like an aisle sign. */
export function AisleHead({ name, count }: { name: string; count?: string }) {
  const p = usePaint();
  return (
    <View
      accessibilityRole="header"
      accessible
      accessibilityLabel={count ? `${name}, ${count}` : name}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
    >
      <View
        style={{
          backgroundColor: p.ink,
          borderRadius: 4,
          paddingHorizontal: 10,
          paddingVertical: 4,
          flexShrink: 1,
        }}
      >
        <Word size={15} color={p.onInk} numberOfLines={1} style={{ textTransform: 'uppercase' }}>
          {name}
        </Word>
      </View>
      <View style={{ flex: 1, height: 2, backgroundColor: p.rail }} />
      {count ? (
        <Word size={14} color={p.faded}>
          {count}
        </Word>
      ) : null}
    </View>
  );
}

/** A small heading over a group of settings or fields. */
export function GroupHead({ children }: { children: string }) {
  const p = usePaint();
  return (
    <Word
      accessibilityRole="header"
      size={14}
      color={p.faded}
      style={{ textTransform: 'uppercase', letterSpacing: 1 }}
    >
      {children}
    </Word>
  );
}

type Tone = 'ink' | 'pull' | 'sticker';

/** The one filled button of a screen. */
export function MainAction({
  label,
  icon,
  onPress,
  disabled,
  tone = 'ink',
  spoken,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  tone?: Tone;
  spoken?: string;
}) {
  const p = usePaint();
  const fill = tone === 'pull' ? p.pull : tone === 'sticker' ? p.sticker : p.ink;
  const on = tone === 'pull' ? p.onPull : tone === 'sticker' ? p.onSticker : p.onInk;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({
        minHeight: 54,
        borderRadius: CORNER,
        backgroundColor: fill,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        paddingHorizontal: 18,
        paddingVertical: 10,
        opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <Glyph name={icon} size={20} color={on} weight="semibold" />
      <Word size={19} color={on}>
        {label}
      </Word>
    </Pressable>
  );
}

/** A second-rank action: outlined, never filled. */
export function QuietAction({
  label,
  icon,
  onPress,
  disabled,
  color,
  spoken,
}: {
  label: string;
  icon: IconName;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  spoken?: string;
}) {
  const p = usePaint();
  const c = color ?? p.ink;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={spoken ?? label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({
        minHeight: TARGET,
        flexGrow: 1,
        borderRadius: CORNER,
        borderWidth: 1.5,
        borderColor: c,
        backgroundColor: pressed ? p.press : p.label,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 8,
        opacity: disabled ? 0.4 : 1,
      })}
    >
      <Glyph name={icon} size={18} color={c} />
      <Word size={17} color={c}>
        {label}
      </Word>
    </Pressable>
  );
}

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
        borderRadius: TARGET / 2,
        backgroundColor: pressed ? p.press : 'transparent',
        opacity: disabled ? 0.35 : 1,
      })}
    >
      <Glyph name={icon} size={22} color={color ?? p.ink} />
    </Pressable>
  );
}

/** A state as a symbol and a word on its wash, so it never depends on colour. */
export function StateChip({ need, word }: { need: Need; word?: string }) {
  const p = usePaint();
  const t = toneOf(p, need);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 5,
        backgroundColor: t.wash,
        borderRadius: 4,
        paddingHorizontal: 7,
        paddingVertical: 3,
      }}
    >
      <Glyph name={t.icon} size={14} color={t.color} />
      <Word size={14} color={t.color}>
        {word ?? t.word}
      </Word>
    </View>
  );
}

/** The date as the big print of a label: day over month. */
export function DateBlock({ day, color, year }: { day: Day; color: string; year?: boolean }) {
  return (
    <View
      style={{ minWidth: 58, alignItems: 'center' }}
      accessible={false}
      importantForAccessibility="no"
    >
      <Figure size={34} color={color}>
        {dayNumber(day)}
      </Figure>
      <Word size={14} color={color} style={{ textTransform: 'uppercase', marginTop: -2 }}>
        {year ? `${monthShort(day)} ${day.slice(2, 4)}` : monthShort(day)}
      </Word>
    </View>
  );
}

/**
 * A markdown as the round yellow sticker it is on the pack, set at a slight angle as if stuck on by hand.
 * One that is only suggested is an empty outline: the place where the sticker would go.
 */
export function Sticker({
  pct,
  size = 46,
  suggested,
}: {
  pct: number;
  size?: number;
  suggested?: boolean;
}) {
  const p = usePaint();
  return (
    <View
      accessible={false}
      importantForAccessibility="no"
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: suggested ? p.label : p.sticker,
        borderWidth: suggested ? 2 : 0,
        borderStyle: 'dashed',
        borderColor: p.mark,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ rotate: '-8deg' }],
      }}
    >
      <Figure
        size={Math.round(size * 0.36)}
        color={suggested ? p.mark : p.onSticker}
        maxFontSizeMultiplier={1.2}
      >
        {`-${pct}%`}
      </Figure>
    </View>
  );
}

export interface Choice<T> {
  readonly value: T;
  readonly label: string;
  readonly spoken?: string;
}

/** One choice out of a few, as tags in a row that wraps. The chosen tag is inked, so it does not depend on colour. */
export function Choices<T extends string | number>({
  name,
  choices,
  value,
  onChange,
}: {
  name: string;
  choices: readonly Choice<T>[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  const p = usePaint();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={name}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}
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
            accessibilityState={{ checked: on }}
            accessibilityLabel={c.spoken ?? c.label}
            style={({ pressed }) => ({
              minHeight: TARGET,
              minWidth: TARGET + 8,
              paddingHorizontal: 14,
              borderRadius: CORNER,
              borderWidth: 1.5,
              borderColor: on ? p.ink : p.rule,
              backgroundColor: on ? p.ink : pressed ? p.press : p.label,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <Word size={17} color={on ? p.onInk : p.ink}>
              {c.label}
            </Word>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A count changed by one with large keys, or typed. While typing, the field shows exactly what was typed; the
 * value follows it whenever it is a number in range, and the field is put right when typing ends.
 */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min: number;
  max: number;
}) {
  const p = usePaint();
  const [draft, setDraft] = useState<string | null>(null);
  const clamp = (n: number): number => Math.min(max, Math.max(min, n));
  const set = (n: number): void => {
    const next = clamp(n);
    if (next !== value) tick();
    setDraft(null);
    onChange(next);
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <IconButton
        icon="decrement"
        label={`One fewer, ${label}`}
        onPress={() => set(value - 1)}
        disabled={value <= min}
      />
      <TextInput
        accessibilityLabel={label}
        value={draft ?? String(value)}
        onChangeText={(t) => {
          const digits = t.replace(/\D/g, '').slice(0, 4);
          setDraft(digits);
          // An empty or out-of-range entry counts as the nearest allowed number until it is typed further.
          onChange(clamp(digits === '' ? min : Number(digits)));
        }}
        onBlur={() => setDraft(null)}
        keyboardType="number-pad"
        selectTextOnFocus
        maxLength={4}
        maxFontSizeMultiplier={1.4}
        style={{
          minWidth: 92,
          minHeight: 56,
          textAlign: 'center',
          fontSize: 30,
          fontWeight: '700',
          fontVariant: ['tabular-nums'],
          color: draft !== null && String(value) !== draft ? p.pull : p.ink,
          backgroundColor: p.label,
          borderColor: p.rule,
          borderWidth: 1,
          borderRadius: CORNER,
          paddingVertical: 6,
        }}
      />
      <IconButton
        icon="increment"
        label={`One more, ${label}`}
        onPress={() => set(value + 1)}
        disabled={value >= max}
      />
    </View>
  );
}

/** A labelled text field. */
export function Field({
  label,
  hint,
  ...input
}: TextInputProps & { label: string; hint?: string }) {
  const p = usePaint();
  return (
    <View style={{ gap: 6 }}>
      <GroupHead>{label}</GroupHead>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={p.faded}
        maxFontSizeMultiplier={1.6}
        {...input}
        style={{
          minHeight: 52,
          fontSize: 18,
          color: p.ink,
          backgroundColor: p.label,
          borderColor: p.rule,
          borderWidth: 1,
          borderRadius: CORNER,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      />
      {hint ? <Text style={{ color: p.faded, fontSize: 14 }}>{hint}</Text> : null}
    </View>
  );
}

/** A row in a list of settings or records: symbol, one or two lines, and what tapping does. */
export function Line({
  icon,
  title,
  note,
  onPress,
  disabled,
  last,
  color,
  trailing,
}: {
  icon: IconName;
  title: string;
  note?: string;
  onPress?: () => void;
  disabled?: boolean;
  last?: boolean;
  color?: string;
  trailing?: ReactNode;
}) {
  const p = usePaint();
  const body = (
    <>
      <Glyph name={icon} size={20} color={color ?? p.ink} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: color ?? p.ink, fontSize: 17, fontWeight: '600' }} numberOfLines={2}>
          {title}
        </Text>
        {note ? (
          <Text style={{ color: p.faded, fontSize: 14 }} numberOfLines={2}>
            {note}
          </Text>
        ) : null}
      </View>
      {trailing ?? (onPress ? <Glyph name="chevronRight" size={16} color={p.faded} /> : null)}
    </>
  );
  const row: ViewStyle = {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    borderBottomWidth: last ? 0 : 1,
    borderBottomColor: p.rule,
  };
  if (!onPress) return <View style={row}>{body}</View>;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={note ? `${title}. ${note}` : title}
      accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => [row, { opacity: disabled ? 0.4 : pressed ? 0.6 : 1 }]}
    >
      {body}
    </Pressable>
  );
}

export function SwitchLine({
  icon,
  title,
  note,
  value,
  onChange,
  last,
}: {
  icon: IconName;
  title: string;
  note?: string;
  value: boolean;
  onChange: (value: boolean) => void;
  last?: boolean;
}) {
  const p = usePaint();
  return (
    <Line
      icon={icon}
      title={title}
      note={note}
      last={last}
      trailing={
        <Switch
          accessibilityLabel={title}
          value={value}
          onValueChange={onChange}
          trackColor={{ true: p.blue, false: p.rule }}
        />
      }
    />
  );
}

/** An empty view: a large symbol, one headline, one hint and the action that fills it. */
export function Empty({
  icon,
  headline,
  hint,
  children,
}: {
  icon: IconName;
  headline: string;
  hint: string;
  children?: ReactNode;
}) {
  const p = usePaint();
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 12 }}>
      <View
        style={{
          width: 92,
          height: 92,
          borderRadius: 46,
          backgroundColor: p.label,
          borderWidth: 1,
          borderColor: p.rule,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Glyph name={icon} size={42} color={p.rail} />
      </View>
      <Head size={24} color={p.ink} style={{ textAlign: 'center' }}>
        {headline}
      </Head>
      <Text style={{ color: p.faded, fontSize: 16, textAlign: 'center' }}>{hint}</Text>
      {children ? <View style={{ alignSelf: 'stretch', marginTop: 8 }}>{children}</View> : null}
    </View>
  );
}
