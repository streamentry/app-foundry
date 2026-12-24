import { useMemo, useState } from 'react';
import { Platform, Pressable, useColorScheme, View } from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { Icon } from '@foundry/icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { LONGEST } from '../src/domain/check.ts';
import { addDays, atHour, dayOf, type Day } from '../src/domain/days.ts';
import { inTotal, perUnit } from '../src/domain/figures.ts';
import { itemKey } from '../src/domain/items.ts';
import type { Outcome } from '../src/domain/latch.ts';
import { knownItems, knownSuppliers } from '../src/domain/names.ts';
import {
  readMoney,
  readWeight,
  writeAmount,
  writeMoney,
  writeWeight,
} from '../src/domain/typed.ts';
import type { Test, Unit } from '../src/domain/types.ts';
import { deleteTest, editTest, newId, startTest, today } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { ask, useStay } from '../src/ui/ask.ts';
import { weekDay } from '../src/ui/dates.ts';
import { Entry } from '../src/ui/Entry.tsx';
import { SIZE, useColors } from '../src/ui/look.ts';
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

/** The day with a step to each side, and the phone's own calendar for a day further back. */
function DayDial({ day, onChange }: { day: Day; onChange: (day: Day) => void }) {
  const colors = useColors();
  const dark = useColorScheme() === 'dark';
  const [open, setOpen] = useState(false);
  const now = today();
  const first = addDays(now, -OLDEST);
  const noon = (d: Day): Date => new Date(atHour(d, 12));
  const picked = (event: DateTimePickerEvent, at?: Date): void => {
    // Android shows a dialog of its own, which has closed by now.
    if (Platform.OS === 'android') setOpen(false);
    if (event.type === 'set' && at) onChange(dayOf(at));
  };
  return (
    <View style={{ gap: 2 }}>
      <Say as="small" color="soft">
        {START.date}
      </Say>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Dial
          label={START.date}
          value={weekDay(day)}
          less={day > first ? () => onChange(addDays(day, -1)) : null}
          more={day < now ? () => onChange(addDays(day, 1)) : null}
        />
        <IconButton icon="calendar" label={SPOKEN.pickDay} onPress={() => setOpen(!open)} />
        {day === now ? null : (
          <SlabButton make="plain" label={DO.today} icon="today" onPress={() => onChange(now)} />
        )}
      </View>
      {open ? (
        <DateTimePicker
          mode="date"
          value={noon(day)}
          minimumDate={noon(first)}
          maximumDate={noon(now)}
          display={Platform.OS === 'ios' ? 'inline' : 'default'}
          themeVariant={dark ? 'dark' : 'light'}
          accentColor={colors.oxblood}
          onChange={picked}
        />
      ) : null}
    </View>
  );
}

/** Names from the book, to tap instead of typing them a second way. */
function Known({
  names,
  onChoose,
}: {
  names: readonly string[];
  onChoose: (name: string) => void;
}) {
  const colors = useColors();
  if (names.length === 0) return null;
  return (
    <View
      accessibilityLabel={START.known}
      style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: -10 }}
    >
      {names.map((name) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          accessibilityLabel={name}
          onPress={() => onChoose(name)}
          style={({ pressed }) => ({
            minHeight: SIZE.touch,
            maxWidth: '100%',
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: SIZE.corner,
            backgroundColor: colors.sheet,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Icon name="history" size={16} color={colors.soft} />
          <Say style={{ flexShrink: 1 }}>{name}</Say>
        </Pressable>
      ))}
    </View>
  );
}

function Form({ old }: { old: Test | null }) {
  const { tests, settings } = useLedger();
  const [id] = useState(() => old?.id ?? newId());
  const [unit, setUnit] = useState<Unit>(old?.unit ?? settings.unit);
  const money = old?.money ?? settings.money;
  const [item, setItem] = useState(old?.item ?? '');
  const [typedWeight, setTypedWeight] = useState(old ? writeWeight(old.weight, old.unit) : '');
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

  const weight = readWeight(typedWeight, unit);
  // Weights move only while a ticket is open.
  const locked = old?.status === 'closed';
  const typed = readMoney(cost, money);
  const known = typed !== null && typed !== undefined;
  const total = known && spread === 'each' ? (weight ? inTotal(typed, weight, unit) : null) : typed;
  const other =
    weight && known
      ? spread === 'total'
        ? `${writeMoney(perUnit(typed, weight, unit), money)}/${unit}`
        : writeMoney(inTotal(typed, weight, unit), money)
      : null;
  const items = useMemo(() => (old ? [] : knownItems(tests, item)), [old, tests, item]);
  // The supplier of last time comes first, then the others.
  const suppliers = useMemo(() => {
    const same = tests.filter((t) => itemKey(t.item) === itemKey(item));
    const all = [...knownSuppliers(same, supplier), ...knownSuppliers(tests, supplier)];
    return [...new Set(all)].slice(0, 6);
  }, [tests, item, supplier]);

  const once = useLatch();
  const save = (): Outcome => {
    setTried(true);
    if (item.trim() === '' || !weight || total === null || total === undefined) return 'refused';
    const details = {
      weight,
      cost: total,
      item: item.trim(),
      supplier: supplier.trim(),
      date: day,
      note: note.trim(),
    };
    const saved = old
      ? editTest(id, details)
      : startTest({
          ...details,
          id,
          unit,
          money,
          status: 'open',
          closedOn: null,
          touchedOn: day,
          lines: [],
          createdAt: Date.now(),
        });
    if (!saved) return 'refused';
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
        <Known names={items} onChoose={edit(setItem)} />
        <Entry
          figures
          icon="scale"
          label={START.weight}
          after={unit}
          value={typedWeight}
          onChangeText={edit(setTypedWeight)}
          editable={!locked}
          note={locked ? START.closedWeight : null}
          wrong={weight === undefined || (tried && weight === null) ? START.badWeight(unit) : null}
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
          placeholder={START.optional}
          value={supplier}
          onChangeText={edit(setSupplier)}
          maxLength={LONGEST.name}
        />
        <Known names={suppliers} onChoose={edit(setSupplier)} />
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
