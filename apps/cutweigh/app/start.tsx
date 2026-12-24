import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { LONGEST } from '../src/domain/check.ts';
import { addDays, type Day } from '../src/domain/days.ts';
import { inTotal, perUnit } from '../src/domain/figures.ts';
import { itemKey } from '../src/domain/items.ts';
import type { Outcome } from '../src/domain/latch.ts';
import { newestFirst } from '../src/domain/order.ts';
import {
  readMoney,
  readWeight,
  writeAmount,
  writeMoney,
  writeWeight,
} from '../src/domain/typed.ts';
import type { Test, Unit } from '../src/domain/types.ts';
import { deleteTest, newId, saveTest, today } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { ask, useStay } from '../src/ui/ask.ts';
import { weekDay } from '../src/ui/dates.ts';
import { Entry } from '../src/ui/Entry.tsx';
import { Inset, Page } from '../src/ui/Page.tsx';
import { Dial, Either, IconButton, SlabButton } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { useLatch } from '../src/ui/useLatch.ts';
import { Gone } from '../src/views/Gone.tsx';
import { CONFIRM, DO, SPOKEN, START } from '../src/words.ts';

const UNITS = [
  { value: 'kg', label: 'kg' },
  { value: 'lb', label: 'lb' },
] as const;
type Spread = 'total' | 'each';

/** A year is far more than anybody catches up on. */
const OLDEST = 365;

function DayDial({ day, onChange }: { day: Day; onChange: (day: Day) => void }) {
  const now = today();
  return (
    <View style={{ gap: 2 }}>
      <Say as="small" color="soft">
        {START.date}
      </Say>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Dial
          label={START.date}
          value={weekDay(day)}
          less={day > addDays(now, -OLDEST) ? () => onChange(addDays(day, -1)) : null}
          more={day < now ? () => onChange(addDays(day, 1)) : null}
        />
        {day === now ? null : (
          <SlabButton make="plain" label={DO.today} icon="today" onPress={() => onChange(now)} />
        )}
      </View>
    </View>
  );
}

function Form({ old }: { old: Test | null }) {
  const { tests, settings } = useLedger();
  const [id] = useState(() => old?.id ?? newId());
  const [unit, setUnit] = useState<Unit>(old?.unit ?? settings.unit);
  const money = old?.money ?? settings.money;
  const [item, setItem] = useState(old?.item ?? '');
  const [weight, setWeight] = useState(old ? writeWeight(old.grams, old.unit) : '');
  const [cost, setCost] = useState(old ? writeAmount(old.cost, money) : '');
  const [spread, setSpread] = useState<Spread>('total');
  const [supplier, setSupplier] = useState(old?.supplier ?? '');
  const [day, setDay] = useState<Day>(old?.date ?? today());
  const [note, setNote] = useState(old?.note ?? '');
  const [tried, setTried] = useState(false);
  const [touched, setTouched] = useState(false);
  const letGo = useStay(touched);
  const edit =
    <T,>(set: (value: T) => void) =>
    (value: T): void => {
      setTouched(true);
      set(value);
    };

  // An untouched weight keeps its exact grams, also where the unit shows fewer figures.
  const grams =
    old && weight === writeWeight(old.grams, old.unit) ? old.grams : readWeight(weight, unit);
  const typed = readMoney(cost, money);
  const known = typed !== null && typed !== undefined;
  const total = known && spread === 'each' ? (grams ? inTotal(typed, grams, unit) : null) : typed;
  const other =
    grams && known
      ? spread === 'total'
        ? `${writeMoney(perUnit(typed, grams, unit), money)}/${unit}`
        : writeMoney(inTotal(typed, grams, unit), money)
      : null;
  const usual = useMemo(() => {
    const last = newestFirst(tests).find((t) => itemKey(t.item) === itemKey(item));
    return last?.supplier.trim() ?? '';
  }, [tests, item]);

  const once = useLatch();
  const save = (): Outcome => {
    setTried(true);
    if (item.trim() === '' || !grams || total === null || total === undefined) return 'refused';
    const base = old ?? {
      money,
      status: 'open',
      closedOn: null,
      touchedOn: day,
      lines: [],
      createdAt: Date.now(),
    };
    const next: Test = {
      ...base,
      id,
      unit,
      grams,
      cost: total,
      item: item.trim(),
      supplier: supplier.trim(),
      date: day,
      note: note.trim(),
    };
    if (!saveTest(next)) return 'refused';
    letGo();
    if (old) router.back();
    else router.replace({ pathname: '/weigh', params: { id } });
    return 'left';
  };
  const remove = (test: Test) => (): void =>
    ask(
      CONFIRM.remove,
      CONFIRM.removeBody(test.item, test.lines.length),
      CONFIRM.removeYes,
      () => {
        if (!deleteTest(test.id)) return;
        letGo();
        router.dismissTo('/');
      },
      true,
    );

  return (
    <Page
      counter={
        <SlabButton
          label={old ? DO.save : DO.begin}
          icon={old ? 'save' : 'scale'}
          onPress={() => once(save)}
        />
      }
    >
      <Stack.Screen
        options={{
          title: old ? START.editTitle : START.title,
          headerRight: old
            ? () => <IconButton icon="delete" label={SPOKEN.remove} onPress={remove(old)} />
            : undefined,
        }}
      />
      <Inset top={8} gap={18}>
        <Entry
          icon="tag"
          label={START.item}
          placeholder={START.itemHint}
          value={item}
          onChangeText={edit(setItem)}
          maxLength={LONGEST.name}
          autoFocus={!old}
          wrong={tried && item.trim() === '' ? START.badItem : null}
        />
        <Entry
          figures
          icon="scale"
          label={START.weight}
          after={unit}
          value={weight}
          onChangeText={edit(setWeight)}
          wrong={grams === undefined || (tried && grams === null) ? START.badWeight(unit) : null}
        />
        {old ? null : (
          <Either label={START.unit} options={UNITS} value={unit} onChange={edit(setUnit)} />
        )}
        <Entry
          figures
          icon="money"
          label={START.cost}
          after={spread === 'each' ? `${money.symbol}/${unit}` : money.symbol}
          value={cost}
          onChangeText={edit(setCost)}
          wrong={typed === undefined || (tried && typed === null) ? START.badCost : null}
          note={other === null ? null : START.comes(other)}
        />
        <Either
          label={START.cost}
          options={[
            { value: 'total', label: START.total },
            { value: 'each', label: START.each(unit) },
          ]}
          value={spread}
          onChange={edit(setSpread)}
        />
        <Entry
          icon="truck"
          label={START.supplier}
          placeholder={usual || START.optional}
          value={supplier}
          onChangeText={edit(setSupplier)}
          maxLength={LONGEST.name}
        />
        <DayDial day={day} onChange={edit(setDay)} />
        <Entry
          multiline
          icon="note"
          label={START.note}
          placeholder={START.optional}
          value={note}
          onChangeText={edit(setNote)}
          maxLength={LONGEST.note}
        />
      </Inset>
    </Page>
  );
}

export default function StartPage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { tests } = useLedger();
  const [old] = useState(() => tests.find((t) => t.id === id) ?? null);
  return id !== undefined && old === null ? <Gone /> : <Form old={old} />;
}
