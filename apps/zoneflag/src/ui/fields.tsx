import { useState, type ReactNode } from 'react';
import { Platform, TextInput, useColorScheme, View, type TextInputProps } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { dateOf, dayOf, sayDay } from '../yard/day.ts';
import { UNREAD } from '../yard/say.ts';
import type { Length, Read, System, TapeFields } from '../yard/tape.ts';
import { sayLength } from '../yard/tape.ts';
import type { Day } from '../yard/types.ts';
import { FINGER, useLargeType, useLook } from './look.ts';
import { IconButton, PickChip } from './press.tsx';
import { Type } from './Type.tsx';

/** A place to write, with its name above it and a remark under it when something is wrong. */
export function Write({
  name,
  wrong,
  end,
  lines = 1,
  beside = false,
  ...input
}: TextInputProps & {
  name: string;
  wrong?: string | null;
  end?: ReactNode;
  lines?: number;
  /** Shares a row with something else and takes the room that is left. */
  beside?: boolean;
}) {
  const look = useLook();
  const [here, setHere] = useState(false);
  return (
    <View style={{ gap: 5, ...(beside ? { flex: 1 } : null) }}>
      <Type cut="small" hue="soft" accessibilityElementsHidden importantForAccessibility="no">
        {name}
      </Type>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: FINGER,
          borderRadius: 12,
          borderWidth: here ? 2 : 1.5,
          borderColor: wrong ? look.alarm : here ? look.press : look.rim,
          backgroundColor: look.panel,
        }}
      >
        <TextInput
          accessibilityLabel={wrong ? `${name}. ${wrong}` : name}
          placeholderTextColor={look.soft}
          selectionColor={look.press}
          multiline={lines > 1}
          {...input}
          onFocus={(e) => {
            setHere(true);
            input.onFocus?.(e);
          }}
          onBlur={(e) => {
            setHere(false);
            input.onBlur?.(e);
          }}
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: lines > 1 ? 26 * lines : FINGER - 4,
            paddingHorizontal: 13,
            paddingVertical: lines > 1 ? 11 : 6,
            textAlignVertical: lines > 1 ? 'top' : 'center',
            color: look.ink,
            fontSize: 17,
          }}
        />
        {end === undefined ? null : (
          <Type hue="soft" style={{ paddingEnd: 13 }}>
            {end}
          </Type>
        )}
      </View>
      {wrong ? (
        <Type cut="small" hue="alarm" accessibilityLiveRegion="polite">
          {wrong}
        </Type>
      ) : null}
    </View>
  );
}

const INCH_KEYS = Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'default';
const FRACTIONS = ['1/4', '1/2', '3/4'] as const;

/** A length as it stands on the tape. Says what it understood while it is written, or why it did not. */
export function Reading({
  name,
  system,
  fields,
  read,
  onChange,
}: {
  name: string;
  system: System;
  fields: TapeFields;
  read: Read;
  onChange: (fields: TapeFields) => void;
}) {
  const untouched = !read.ok && read.why === 'empty';
  const echo = read.ok ? sayLength(read.length, system) : untouched ? '' : UNREAD[read.why];
  const whole = fields.inches.trim().split(' ')[0] ?? '';
  const inches = whole.includes('/') ? '' : whole;
  const part = FRACTIONS.find((f) => fields.inches.endsWith(f));
  const large = useLargeType();
  const keys = { keyboardType: 'decimal-pad', maxLength: 9 } as const;
  return (
    <View style={{ gap: 8 }}>
      {system === 'meters' ? (
        <Write
          name={name}
          value={fields.meters}
          onChangeText={(meters) => onChange({ ...fields, meters })}
          end="m"
          {...keys}
        />
      ) : (
        <>
          <View style={{ flexDirection: large ? 'column' : 'row', gap: 10 }}>
            <Write
              beside={!large}
              name={name}
              value={fields.feet}
              onChangeText={(feet) => onChange({ ...fields, feet })}
              end="ft"
              accessibilityLabel={`${name}, feet`}
              {...keys}
            />
            <Write
              beside={!large}
              name="and inches"
              value={fields.inches}
              onChangeText={(text) => onChange({ ...fields, inches: text })}
              end="in"
              accessibilityLabel={`${name}, inches`}
              {...keys}
              // Sixteenths need a slash and a space, which number pads do not have.
              keyboardType={INCH_KEYS}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {FRACTIONS.map((f) => (
              <PickChip
                key={f}
                label={f}
                say={`${f} inch more`}
                many
                chosen={part === f}
                onPress={() =>
                  onChange({ ...fields, inches: part === f ? inches : `${inches} ${f}`.trim() })
                }
              />
            ))}
          </View>
        </>
      )}
      <Type
        cut="small"
        hue={read.ok || untouched ? 'soft' : 'alarm'}
        accessibilityLiveRegion="polite"
      >
        {echo}
      </Type>
    </View>
  );
}

/** What a form knows about one length: the words in the fields and what was stored before. */
export type LengthDraft = { readonly fields: TapeFields; readonly stored: Length | null };

/** A date from the phone's own calendar. */
export function DayPick({
  day,
  none,
  least,
  most,
  onPick,
}: {
  day: Day | null;
  none: string;
  least?: Day;
  most?: Day;
  onPick: (day: Day) => void;
}) {
  const look = useLook();
  const dark = useColorScheme() === 'dark';
  const [open, setOpen] = useState(false);
  const words = day === null ? none : sayDay(day);
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        <PickChip
          label={words}
          say={day === null ? none : `Date: ${words}. Change`}
          icon="calendar"
          chosen={false}
          onPress={() => setOpen(!open)}
        />
      </View>
      {open ? (
        <DateTimePicker
          mode="date"
          value={dateOf(day ?? least ?? dayOf(Date.now()))}
          minimumDate={least === undefined ? undefined : dateOf(least)}
          maximumDate={most === undefined ? undefined : dateOf(most)}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          accentColor={look.press}
          onValueChange={(_, date) => {
            setOpen(false);
            onPick(dayOf(date.getTime()));
          }}
          onDismiss={() => setOpen(false)}
        />
      ) : null}
    </View>
  );
}

/** Two buttons around a figure, for values that go up and down in steps. */
export function Dial({
  name,
  words,
  onLess,
  onMore,
}: {
  name: string;
  words: string;
  /** Left out at the end of the scale. */
  onLess?: () => void;
  onMore?: () => void;
}) {
  const nothing = (): void => undefined;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={name}
      accessibilityValue={{ text: words }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        (nativeEvent.actionName === 'increment' ? onMore : onLess)?.()
      }
      style={{ flexDirection: 'row', alignItems: 'center' }}
    >
      <IconButton
        icon="decrement"
        label="Less"
        off={onLess === undefined}
        onPress={onLess ?? nothing}
      />
      <Type cut="name" style={{ minWidth: 64, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
        {words}
      </Type>
      <IconButton
        icon="increment"
        label="More"
        off={onMore === undefined}
        onPress={onMore ?? nothing}
      />
    </View>
  );
}
