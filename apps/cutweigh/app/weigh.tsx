import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { lastPrice } from '../src/domain/book.ts';
import { LONGEST } from '../src/domain/check.ts';
import { figures } from '../src/domain/figures.ts';
import type { Outcome } from '../src/domain/latch.ts';
import { nameKey, suggest, type Name } from '../src/domain/names.ts';
import { spokenWeight } from '../src/domain/spoken.ts';
import { PLACES, readWeight, withUnit, writeWeight } from '../src/domain/typed.ts';
import { KINDS, type Line, type LineKind, type Test } from '../src/domain/types.ts';
import { newId, removeLine, saveLine, weigh } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { BlockBar } from '../src/ui/BlockBar.tsx';
import { KIND_ICON } from '../src/ui/kinds.ts';
import { SIZE, useColors, useSideways } from '../src/ui/look.ts';
import { Counter, Inset } from '../src/ui/Page.tsx';
import { Pad, Readout } from '../src/ui/Pad.tsx';
import { Either, IconButton, SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { useLatch } from '../src/ui/useLatch.ts';
import { Gone } from '../src/views/Gone.tsx';
import { DO, KIND, SPOKEN, TICKET, WEIGH } from '../src/words.ts';

const KIND_OPTIONS = KINDS.map((kind) => ({
  value: kind,
  label: KIND[kind],
  icon: KIND_ICON[kind],
}));

/** A name to tap. Reversed and checked when chosen, so that it shows without color. */
function NameSlab({
  name: { name, kind },
  used,
  chosen,
  onPress,
}: {
  name: Name;
  used: boolean;
  chosen: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  const front = chosen ? colors.paper : used ? colors.soft : colors.ink;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      accessibilityLabel={`${name}, ${KIND[kind]}`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: SIZE.wet,
        minWidth: 92,
        maxWidth: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: SIZE.corner,
        backgroundColor: chosen ? colors.ink : colors.sheet,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Icon name={chosen ? 'check' : KIND_ICON[kind]} size={18} color={front} />
      <Say as="action" style={{ color: front, flexShrink: 1 }}>
        {name}
      </Say>
    </Pressable>
  );
}

/** A name nobody has used yet, and what kind of thing it is. */
function NewName({ start, onDone }: { start: Name; onDone: (name: Name) => void }) {
  const colors = useColors();
  const [name, setName] = useState(start.name);
  const [kind, setKind] = useState<LineKind>(start.kind);
  const done = (): void => {
    if (name.trim() !== '') onDone({ name: name.trim(), kind });
  };
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        autoFocus
        accessibilityLabel={WEIGH.name}
        placeholder={WEIGH.name}
        placeholderTextColor={colors.soft}
        value={name}
        onChangeText={setName}
        maxLength={LONGEST.name}
        returnKeyType="done"
        onSubmitEditing={done}
        style={{
          minHeight: SIZE.wet,
          paddingHorizontal: 12,
          fontSize: 20,
          color: colors.ink,
          backgroundColor: colors.sheet,
          borderBottomWidth: 2,
          borderBottomColor: colors.ink,
        }}
      />
      <Either label={WEIGH.kind} options={KIND_OPTIONS} value={kind} onChange={setKind} />
      <SlabButton
        make="plain"
        label={DO.add}
        icon="check"
        disabled={name.trim() === ''}
        onPress={done}
      />
    </View>
  );
}

/** What the scale should still find. While weighing this is the largest figure on the paper. */
function StillThere({ test }: { test: Test }) {
  const colors = useColors();
  const { left, over } = figures(test);
  const label = over ? TICKET.over : left === 0 ? TICKET.balanced : TICKET.left;
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${label}: ${spokenWeight(Math.abs(left), test.unit)}`}
    >
      <Say as="balance">{withUnit(Math.abs(left), test.unit)}</Say>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {over || left === 0 ? (
          <Icon name={over ? 'warning' : 'done'} size={16} color={colors.ink} />
        ) : null}
        <Say as="small" color={over ? 'ink' : 'soft'}>
          {label}
        </Say>
      </View>
    </View>
  );
}

/** The line that was just weighed, and the way to take it back. */
function JustWeighed({ line, test }: { line: Line; test: Test }) {
  const text = WEIGH.weighed(line.name, withUnit(line.grams, test.unit));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      <Say as="small" color="haze" numberOfLines={1} style={{ flex: 1, paddingStart: 6 }}>
        {text}
      </Say>
      <IconButton
        icon="undo"
        color="chalk"
        label={SPOKEN.undo(text)}
        onPress={() => removeLine(test.id, line.id)}
      />
    </View>
  );
}

function Scale({ test, old }: { test: Test; old: Line | null }) {
  const colors = useColors();
  const sideways = useSideways();
  const { tests } = useLedger();
  const { id, unit } = test;
  const [name, setName] = useState<Name | null>(old);
  const [text, setText] = useState(old ? writeWeight(old.grams, unit) : '');
  const [naming, setNaming] = useState(false);
  const [lineId, setLineId] = useState(() => old?.id ?? newId());
  const names = useMemo(() => suggest(tests, test), [tests, test]);
  const same = (n: Name): boolean =>
    name !== null && n.kind === name.kind && nameKey(n.name) === nameKey(name.name);
  // A name that was typed just now is not in the book yet.
  const shown = name && !names.some(same) ? [{ ...name, used: false }, ...names] : names;

  const grams = old && text === writeWeight(old.grams, unit) ? old.grams : readWeight(text, unit);
  const ready = name !== null && typeof grams === 'number';
  const room = figures(test).left + (old?.grams ?? 0);
  const once = useLatch();
  const done = (): Outcome => {
    if (name === null || typeof grams !== 'number') return 'refused';
    const kept = old && same(old);
    const price = kept ? old.price : lastPrice(tests, test, name.name, name.kind);
    const line: Line = { id: lineId, kind: name.kind, name: name.name, grams, price };
    if (!(old ? saveLine(id, line) : weigh(id, line))) return 'refused';
    if (old) {
      router.back();
      return 'left';
    }
    setLineId(newId());
    setName(null);
    setText('');
    return 'stays';
  };
  const remove = (line: Line) => (): Outcome => {
    if (!removeLine(id, line.id)) return 'refused';
    router.back();
    return 'left';
  };
  const last = old ? undefined : test.lines.at(-1);
  const choose = (n: Name) => (): void => {
    setNaming(false);
    setName({ name: n.name, kind: n.kind });
  };
  return (
    <View
      style={{ flex: 1, flexDirection: sideways ? 'row' : 'column', backgroundColor: colors.paper }}
    >
      <Stack.Screen
        options={{
          title: old ? WEIGH.editTitle : test.item,
          headerRight: old
            ? () => (
                <IconButton
                  icon="delete"
                  label={SPOKEN.undo(old.name)}
                  onPress={() => once(remove(old))}
                />
              )
            : undefined,
        }}
      />
      <View style={{ flex: 1 }}>
        <BlockBar test={test} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          <Inset top={8} gap={12}>
            <StillThere test={test} />
            {naming ? (
              <NewName
                start={old && name ? name : { name: '', kind: 'cut' }}
                onDone={(n) => choose(n)()}
              />
            ) : (
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={WEIGH.choose}
                style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
              >
                {shown.map((n) => (
                  <NameSlab
                    key={`${n.kind} ${nameKey(n.name)}`}
                    name={n}
                    used={n.used}
                    chosen={same(n)}
                    onPress={choose(n)}
                  />
                ))}
                <SlabButton
                  make="plain"
                  label={SPOKEN.newName}
                  icon="add"
                  onPress={() => setNaming(true)}
                />
              </View>
            )}
          </Inset>
        </ScrollView>
      </View>
      {naming ? null : (
        <Counter>
          {last && !sideways ? <JustWeighed line={last} test={test} /> : null}
          {typeof grams === 'number' && grams > room ? (
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 6 }}>
              <Icon name="warning" size={18} color={colors.chalk} />
              <Say as="small" color="chalk" style={{ flex: 1 }}>
                {WEIGH.tooMuch}
              </Say>
            </View>
          ) : null}
          <Readout
            name={name?.name ?? WEIGH.choose}
            text={text}
            unit={unit}
            spoken={`${name?.name ?? WEIGH.choose} ${text === '' ? SPOKEN.empty : `${text} ${SPOKEN.units[unit]}`}`}
          />
          <Pad
            text={text}
            places={PLACES[unit]}
            onChange={setText}
            ready={ready}
            action={old ? DO.save : DO.next}
            spoken={old ? DO.save : `${DO.next}: ${name?.name ?? WEIGH.choose}`}
            onDone={() => once(done)}
          />
        </Counter>
      )}
    </View>
  );
}

export default function WeighPage() {
  const { id, line } = useLocalSearchParams<{ id: string; line?: string }>();
  const test = useLedger().tests.find((t) => t.id === id);
  const [old] = useState(() => test?.lines.find((l) => l.id === line) ?? null);
  if (!test || test.status === 'closed' || (line !== undefined && old === null)) return <Gone />;
  return <Scale test={test} old={old} />;
}
