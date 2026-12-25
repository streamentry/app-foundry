import { useState } from 'react';
import { View } from 'react-native';
import { DO, RULE_WORDS, STAGE, actCount, shortLength, spokenLength } from '../src/strings.ts';
import {
  RULE_RANGE,
  addSetup,
  removeSetup,
  renameSetup,
  setPair,
  setupUses,
} from '../src/domain/house.ts';
import { tidy } from '../src/domain/programme.ts';
import { pairSeconds } from '../src/domain/timeline.ts';
import { LIMITS, type House, type Rules, type Setup } from '../src/domain/types.ts';
import { changeHouse, newId } from '../src/state/act.ts';
import { useStore } from '../src/state/store.ts';
import { ask, tell } from '../src/ui/ask.ts';
import { Chips, IconButton, PickChip, PlainButton, Steps } from '../src/ui/controls.tsx';
import { Field } from '../src/ui/Field.tsx';
import { useGel, useInk } from '../src/ui/look.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';

const STEP: Readonly<Record<keyof Rules, number>> = {
  walkOn: 5,
  change: 15,
  guess: 15,
  rest: 1,
  intervalAfter: 5,
  callAhead: 1,
};
const IN_MINUTES: ReadonlySet<keyof Rules> = new Set<keyof Rules>([
  'rest',
  'intervalAfter',
  'callAhead',
]);

export default function Stage() {
  const { house } = useStore();
  const [from, setFrom] = useState<string | null>(null);
  const chosen = house.setups.find((s) => s.id === from) ?? house.setups[0];
  return (
    <Page>
      <Part title={STAGE.setups} note={STAGE.setupsNote}>
        {house.setups.map((s) => (
          <SetupLine key={s.id} setup={s} house={house} />
        ))}
        <NewSetup />
      </Part>
      {chosen ? <Changes house={house} from={chosen} onFrom={setFrom} /> : null}
      <Part title={STAGE.rules}>
        {(Object.keys(RULE_WORDS) as (keyof Rules)[]).map((rule) => (
          <RuleLine key={rule} rule={rule} rules={house.rules} />
        ))}
      </Part>
    </Page>
  );
}

function SetupLine({ setup, house }: { setup: Setup; house: House }) {
  const ink = useInk();
  const gel = useGel(house);
  const { recitals } = useStore();
  const [name, setName] = useState<string | null>(null);
  const uses = setupUses(recitals, setup.id);
  const keep = (): void => {
    const typed = tidy(name ?? '');
    if (typed !== '' && typed !== setup.name)
      if (!changeHouse((h) => renameSetup(h, setup.id, typed)))
        return tell([STAGE.setups, STAGE.taken]);
    setName(null);
  };
  const remove = (): void =>
    ask(STAGE.deleteTitle, STAGE.deleteBody, DO.delete, () => {
      changeHouse((h) => removeSetup(h, recitals, setup.id));
    });
  if (name !== null)
    return (
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Field
            label={STAGE.setups}
            icon="edit"
            value={name}
            maxLength={LIMITS.name}
            autoFocus
            returnKeyType="done"
            onChangeText={setName}
            onSubmitEditing={keep}
          />
        </View>
        <IconButton label={DO.save} icon="save" onPress={keep} />
      </View>
    );
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderBottomWidth: 1,
        borderColor: ink.line,
      }}
    >
      <View style={{ width: 8, height: 32, backgroundColor: gel(setup.id) }} />
      <View style={{ flex: 1 }}>
        <Say as="key">{setup.name}</Say>
        {uses > 0 ? (
          <Say as="small" shade="pencil">{`${STAGE.inUse}: ${actCount(uses)}`}</Say>
        ) : null}
      </View>
      <IconButton label={`Rename ${setup.name}`} icon="edit" onPress={() => setName(setup.name)} />
      <IconButton
        label={`${DO.delete} ${setup.name}`}
        icon="delete"
        shade="late"
        off={uses > 0 || house.setups.length < 2}
        onPress={remove}
      />
    </View>
  );
}

function NewSetup() {
  const [name, setName] = useState('');
  const [trouble, setTrouble] = useState<string | null>(null);
  const add = (): void => {
    if (tidy(name) === '') return;
    const done = changeHouse((h) => addSetup(h, newId(), name));
    setTrouble(done ? null : STAGE.taken);
    if (done) setName('');
  };
  return (
    <View style={{ gap: 8, alignItems: 'flex-start' }}>
      <View style={{ alignSelf: 'stretch' }}>
        <Field
          label={STAGE.newSetup}
          icon="music"
          value={name}
          placeholder={STAGE.newPlaceholder}
          maxLength={LIMITS.name}
          trouble={trouble}
          returnKeyType="done"
          onChangeText={setName}
          onSubmitEditing={add}
        />
      </View>
      <PlainButton label={DO.addSetup} icon="add" off={tidy(name) === ''} onPress={add} />
    </View>
  );
}

/** One setup against all others, instead of a table that no phone is wide enough for. */
function Changes({
  house,
  from,
  onFrom,
}: {
  house: House;
  from: Setup;
  onFrom: (id: string) => void;
}) {
  const gel = useGel(house);
  const others = house.setups.filter((s) => s.id !== from.id);
  if (others.length === 0) return null;
  return (
    <Part title={STAGE.changes} note={STAGE.changesNote}>
      <Chips radio>
        {house.setups.map((s) => (
          <PickChip
            key={s.id}
            label={s.name}
            tint={gel(s.id)}
            on={s.id === from.id}
            onPress={() => onFrom(s.id)}
          />
        ))}
      </Chips>
      {others.map((to) => {
        const seconds = pairSeconds(house, from.id, to.id);
        const own = house.pairs.some(
          (p) => (p.a === from.id && p.b === to.id) || (p.b === from.id && p.a === to.id),
        );
        const put = (s: number | null): void => {
          changeHouse((h) => setPair(h, from.id, to.id, s));
        };
        return (
          <View
            key={to.id}
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 10,
              paddingVertical: 4,
            }}
          >
            <View style={{ flex: 1, minWidth: 100 }}>
              <Say as="key">{to.name}</Say>
              {own ? null : (
                <Say as="small" shade="pencil">
                  {STAGE.usual}
                </Say>
              )}
            </View>
            <IconButton
              label={`${STAGE.reset}: ${to.name}`}
              icon="undo"
              off={!own}
              onPress={() => put(null)}
            />
            <Steps
              label={`${from.name} to ${to.name}`}
              value={shortLength(seconds)}
              spoken={spokenLength(seconds)}
              low={seconds <= 0}
              high={seconds >= LIMITS.changeSeconds}
              onStep={(by) => put(Math.min(LIMITS.changeSeconds, Math.max(0, seconds + by * 5)))}
            />
          </View>
        );
      })}
    </Part>
  );
}

function RuleLine({ rule, rules }: { rule: keyof Rules; rules: Rules }) {
  const [title, about] = RULE_WORDS[rule];
  const [low, high] = RULE_RANGE[rule];
  const value = rules[rule];
  const step = (by: 1 | -1): void => {
    const next = Math.min(high, Math.max(low, value + by * STEP[rule]));
    changeHouse((h) => ({ ...h, rules: { ...h.rules, [rule]: next } }));
  };
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 6,
      }}
    >
      <View style={{ flex: 1, minWidth: 150 }}>
        <Say as="key">{title}</Say>
        <Say as="small" shade="pencil">
          {about}
        </Say>
      </View>
      <Steps
        label={title}
        value={IN_MINUTES.has(rule) ? `${value} min` : shortLength(value)}
        spoken={IN_MINUTES.has(rule) ? `${value} minutes` : spokenLength(value)}
        low={value <= low}
        high={value >= high}
        onStep={step}
      />
    </View>
  );
}
