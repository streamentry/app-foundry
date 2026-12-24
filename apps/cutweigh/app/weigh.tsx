import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { lastPrice } from '../src/domain/book.ts';
import { LONGEST } from '../src/domain/check.ts';
import { figures } from '../src/domain/figures.ts';
import type { Outcome } from '../src/domain/latch.ts';
import { lineKey, suggest, type Name } from '../src/domain/names.ts';
import { spokenWeight } from '../src/domain/spoken.ts';
import { PLACES, readWeight, withUnit, writeWeight } from '../src/domain/typed.ts';
import { KINDS, type Line, type Test } from '../src/domain/types.ts';
import { newId, removeLine, saveLine, weigh } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { ask, useStay } from '../src/ui/ask.ts';
import { BlockBar } from '../src/ui/BlockBar.tsx';
import { KIND_ICON } from '../src/ui/kinds.ts';
import { SIZE, useColors, useTight } from '../src/ui/look.ts';
import { Counter, Ground, Inset, LEAST_PAPER, Pair } from '../src/ui/Page.tsx';
import { Pad, Readout } from '../src/ui/Pad.tsx';
import { Either, IconButton, SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { useLatch } from '../src/ui/useLatch.ts';
import { Gone } from '../src/views/Gone.tsx';
import { useCloseTicket } from '../src/views/useCloseTicket.ts';
import { CONFIRM, DO, KIND, SPOKEN, TICKET, WEIGH } from '../src/words.ts';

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

/** A name nobody has used yet, and what kind of thing it is. The weight typed so far waits behind it. */
function NewName({
  draft,
  onDraft,
  onDone,
  onCancel,
}: {
  draft: Name;
  onDraft: (draft: Name) => void;
  onDone: (name: Name) => void;
  onCancel: () => void;
}) {
  const colors = useColors();
  const empty = draft.name.trim() === '';
  const done = (): void => {
    if (!empty) onDone({ ...draft, name: draft.name.trim() });
  };
  return (
    <View style={{ gap: 10 }}>
      <TextInput
        autoFocus
        accessibilityLabel={WEIGH.name}
        placeholder={WEIGH.name}
        placeholderTextColor={colors.soft}
        value={draft.name}
        onChangeText={(name) => onDraft({ ...draft, name })}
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
      <Either
        label={WEIGH.kind}
        options={KIND_OPTIONS}
        value={draft.kind}
        onChange={(kind) => onDraft({ ...draft, kind })}
      />
      <Pair>
        <SlabButton make="plain" label={DO.cancel} icon="close" onPress={onCancel} />
        <SlabButton make="plain" label={DO.add} icon="check" disabled={empty} onPress={done} />
      </Pair>
    </View>
  );
}

/** What the scale should still find. While weighing this is the largest figure on the paper, where there is room. */
function StillThere({ test, tight }: { test: Test; tight: boolean }) {
  const colors = useColors();
  const { left, over } = figures(test);
  const label = over ? TICKET.over : left === 0 ? TICKET.balanced : TICKET.left;
  return (
    <View
      accessible
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${label}: ${spokenWeight(Math.abs(left), test.unit)}`}
      style={{ flex: 1 }}
    >
      <Say as={tight ? 'line' : 'balance'} maxFontSizeMultiplier={1.4}>
        {withUnit(Math.abs(left), test.unit)}
      </Say>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {over || left === 0 ? (
          <Icon name={over ? 'warning' : 'done'} size={16} color={colors.ink} />
        ) : null}
        <Say
          as="small"
          color={over ? 'ink' : 'soft'}
          maxFontSizeMultiplier={1.4}
          style={{ flexShrink: 1 }}
        >
          {label}
        </Say>
      </View>
    </View>
  );
}

function Scale({ test, old }: { test: Test; old: Line | null }) {
  const colors = useColors();
  const tight = useTight();
  const { tests } = useLedger();
  const { id, unit } = test;
  const [name, setName] = useState<Name | null>(old);
  const [text, setText] = useState('');
  const [draft, setDraft] = useState<Name | null>(null);
  const [lineId, setLineId] = useState(() => old?.id ?? newId());
  /** The line weighed last on this visit. Only that one can be taken back without a question. */
  const [justAdded, setJustAdded] = useState<string | null>(null);
  const names = useMemo(() => suggest(tests, test), [tests, test]);
  const same = (n: Name): boolean => name !== null && lineKey(n) === lineKey(name);
  // A name that was typed just now is not in the book yet.
  const shown = name && !names.some(same) ? [{ ...name, used: false }, ...names] : names;

  // While a line is changed its weight stands there until the first figure is typed.
  const weight = old && text === '' ? old.weight : readWeight(text, unit);
  const ready = name !== null && typeof weight === 'number';
  const { left } = figures(test);
  const room = left + (old?.weight ?? 0);
  const renamed = old !== null && !same(old);
  const letGo = useStay(text !== '' || renamed || (draft?.name ?? '').trim() !== '');
  const once = useLatch();
  const askToClose = useCloseTicket(test);

  const done = (): Outcome => {
    if (name === null || typeof weight !== 'number') return 'refused';
    const price = old && same(old) ? old.price : lastPrice(tests, test, name.name, name.kind);
    const line: Line = { id: lineId, kind: name.kind, name: name.name, weight, price };
    if (!(old ? saveLine(id, line) : weigh(id, line))) return 'refused';
    if (old) {
      letGo();
      router.back();
      return 'left';
    }
    setJustAdded(lineId);
    setLineId(newId());
    setName(null);
    setText('');
    return 'stays';
  };
  const takeBack = (line: Line) => (): Outcome => {
    if (!removeLine(id, line.id)) return 'refused';
    setJustAdded(null);
    return 'stays';
  };
  const remove = (line: Line) => (): void =>
    ask(
      CONFIRM.removeLine(line.name),
      CONFIRM.removeLineBody(withUnit(line.weight, unit)),
      CONFIRM.removeYes,
      () => {
        if (!removeLine(id, line.id)) return;
        letGo();
        router.back();
      },
      true,
    );
  const last = test.lines.find((l) => l.id === justAdded);
  const lastText = last ? WEIGH.weighed(last.name, withUnit(last.weight, unit)) : '';
  const choose = (n: Name): void => {
    setDraft(null);
    setName({ name: n.name, kind: n.kind });
  };
  const figure = text === '' && old ? writeWeight(old.weight, unit) : text;
  const label = name?.name ?? WEIGH.choose;
  return (
    <Ground>
      <Stack.Screen
        options={{
          title: old ? WEIGH.editTitle : test.item,
          headerRight: old
            ? () => (
                <IconButton
                  icon="delete"
                  label={SPOKEN.removeLine(old.name)}
                  onPress={remove(old)}
                />
              )
            : undefined,
        }}
      />
      <View style={{ flex: 1, minHeight: LEAST_PAPER }}>
        <BlockBar test={test} height={tight ? 28 : 48} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 20 }}
        >
          <Inset top={tight ? 2 : 8} gap={tight ? 4 : 12}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <StillThere test={test} tight={tight} />
              {last ? (
                <>
                  {tight ? null : (
                    <Say as="small" color="soft" style={{ flexShrink: 1, textAlign: 'right' }}>
                      {lastText}
                    </Say>
                  )}
                  <IconButton
                    icon="undo"
                    label={SPOKEN.undo(lastText)}
                    onPress={() => once(takeBack(last))}
                  />
                </>
              ) : null}
            </View>
            {left === 0 && !old && text === '' && draft === null ? (
              <SlabButton make="plain" label={DO.close} icon="check" onPress={askToClose} />
            ) : null}
            {draft ? (
              <NewName
                draft={draft}
                onDraft={setDraft}
                onDone={choose}
                onCancel={() => setDraft(null)}
              />
            ) : (
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={WEIGH.choose}
                style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
              >
                {shown.map((n) => (
                  <NameSlab
                    key={lineKey(n)}
                    name={n}
                    used={n.used}
                    chosen={same(n)}
                    onPress={() => choose(n)}
                  />
                ))}
                <SlabButton
                  make="plain"
                  label={SPOKEN.newName}
                  icon="add"
                  onPress={() => setDraft(old && name ? { ...name } : { name: '', kind: 'cut' })}
                />
              </View>
            )}
          </Inset>
        </ScrollView>
      </View>
      {draft ? null : (
        <Counter>
          {typeof weight === 'number' && weight > room ? (
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 6 }}>
              <Icon name="warning" size={18} color={colors.chalk} />
              <Say as="small" color="chalk" maxFontSizeMultiplier={1.2} style={{ flex: 1 }}>
                {WEIGH.tooMuch}
              </Say>
            </View>
          ) : null}
          <Readout
            name={label}
            text={figure}
            unit={unit}
            spoken={`${label} ${figure === '' ? SPOKEN.empty : `${figure} ${SPOKEN.units[unit]}`}`}
            clear={SPOKEN.clear}
            onClear={text === '' ? null : () => setText('')}
          />
          <Pad
            text={text}
            places={PLACES[unit]}
            onChange={setText}
            ready={ready}
            action={old ? DO.save : DO.next}
            spoken={old ? DO.save : `${DO.next}: ${label}`}
            onDone={() => once(done)}
          />
        </Counter>
      )}
    </Ground>
  );
}

export default function WeighPage() {
  const { id, line } = useLocalSearchParams<{ id: string; line?: string }>();
  const test = useLedger().tests.find((t) => t.id === id);
  const [old] = useState(() => test?.lines.find((l) => l.id === line) ?? null);
  if (!test || test.status === 'closed' || (line !== undefined && old === null)) return <Gone />;
  return <Scale test={test} old={old} />;
}
