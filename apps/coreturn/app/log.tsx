import { useState } from 'react';
import { Alert } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { act, newId } from '../src/keep/act.ts';
import { landIn } from '../src/keep/landing.ts';
import { useBoard } from '../src/keep/store.ts';
import { plus, sayDay, type Day } from '../src/logic/day.ts';
import { bareMoney, readMoney } from '../src/logic/money.ts';
import { LONGEST, saveCore, saveSupplier, type Shop, type Supplier } from '../src/logic/shop.ts';
import { partChoices, supplierChoices, windowEnd } from '../src/logic/tag.ts';
import { MONEY_WORDS } from '../src/logic/words.ts';
import { useLeaving } from '../src/ui/leave.ts';
import { DayEntry, Entry } from '../src/ui/Entry.tsx';
import { Page, Part } from '../src/ui/Page.tsx';
import { PickRow, PushButton } from '../src/ui/Press.tsx';
import { useToday } from '../src/ui/style.ts';
import { Gone } from '../src/views/Gone.tsx';
import { WindowPick } from '../src/views/WindowPick.tsx';

const NEW = 'new-supplier';
const MORE = 'more-suppliers';
/** The latest suppliers stand first; the others are one touch away. */
const FEW = 6;
type ReturnBy = 'window' | 'typed' | 'none';
type Form = {
  readonly supplierId: string | undefined;
  readonly name: string;
  readonly windowDays: number | null;
  readonly part: string;
  readonly charge: string;
  readonly start: 'job' | 'van';
  readonly bought: Day;
  readonly by: ReturnBy;
  readonly typed: Day;
  readonly receipt: string;
  readonly job: string;
};

/** Logs a core, or changes what is written on its tag. The fields stand in the order of a parts receipt. */
export default function LogPage() {
  const { id: known } = useLocalSearchParams<{ id?: string }>();
  const { shop, prefs } = useBoard();
  const track = useTrack();
  const today = useToday();
  const [id] = useState(() => known ?? newId());
  const core = shop.cores.find((c) => c.id === known);
  const [first] = useState<Form>(() => {
    const suppliers = supplierChoices(shop);
    const supplier = shop.suppliers.find((s) => s.id === core?.supplierId);
    const bought = core?.bought ?? today;
    const returnBy = core?.returnBy ?? null;
    const usual = windowEnd(supplier, bought);
    return {
      supplierId: core?.supplierId ?? suppliers[0]?.id ?? NEW,
      name: '',
      windowDays: null,
      part: core?.part ?? '',
      charge: core === undefined ? '' : bareMoney(core.charge, prefs.coin.places),
      start: 'job',
      bought,
      by:
        core === undefined || returnBy === usual ? 'window' : returnBy === null ? 'none' : 'typed',
      typed: returnBy ?? plus(bought, 30),
      receipt: core?.receipt ?? '',
      job: core?.job ?? '',
    };
  });
  const [form, setForm] = useState(first);
  const set = (patch: Partial<Form>): void => setForm((before) => ({ ...before, ...patch }));
  const saveAndLeave = useLeaving(form !== first);
  const [everySupplier, setEverySupplier] = useState(false);
  const [supplierKey] = useState(newId);

  const suppliers = supplierChoices(shop);
  const offered = suppliers.filter((s, i) => everySupplier || i < FEW || s.id === form.supplierId);
  const fresh = form.supplierId === NEW;
  const supplier: Supplier | undefined = fresh
    ? { id: supplierKey, name: form.name, windowDays: form.windowDays, note: '' }
    : shop.suppliers.find((s) => s.id === form.supplierId);
  const end = windowEnd(supplier, form.bought);
  const returnBy = form.by === 'typed' ? form.typed : form.by === 'window' ? end : null;

  if (known !== undefined && core === undefined) return <Gone />;

  const save = (): boolean => {
    const charge = readMoney(form.charge, prefs.coin.places);
    const { part, job, receipt, bought, start } = form;
    if (fresh && form.name.trim() === '') {
      Alert.alert('Which supplier?', 'Type the name of the parts counter.');
      return false;
    }
    if (part.trim() !== '' && !charge.ok) {
      Alert.alert('Core charge', MONEY_WORDS[charge.why]);
      return false;
    }
    const write = (now: Shop) => {
      const stocked =
        fresh && supplier !== undefined
          ? saveSupplier(now, supplier)
          : ({ ok: true, shop: now } as const);
      if (!stocked.ok) return stocked;
      const draft = {
        id,
        supplierId: supplier?.id ?? '',
        part,
        job,
        receipt,
        charge: charge.ok ? charge.minor : 0,
        bought,
        returnBy,
        loggedAt: Date.now(),
      };
      return saveCore(stocked.shop, draft, start, today);
    };
    if (!act(write)) return false;
    if (core === undefined) {
      landIn(start);
      track('feature_used', { feature: 'core_logged' });
    }
    return true;
  };

  return (
    <Page
      foot={
        <PushButton
          label="Save tag"
          icon="tag"
          look="hazard"
          wide
          onPress={() => saveAndLeave(save)}
        />
      }
    >
      <Part head="Supplier">
        <PickRow
          label="Supplier"
          options={[
            ...offered.map((s) => ({ value: s.id, label: s.name })),
            ...(offered.length < suppliers.length ? [{ value: MORE, label: 'More' }] : []),
            { value: NEW, label: 'New' },
          ]}
          chosen={form.supplierId}
          onPick={(supplierId) =>
            supplierId === MORE ? setEverySupplier(true) : set({ supplierId })
          }
        />
        {fresh ? (
          <>
            <Entry
              label="Name of the supplier"
              icon="storefront"
              value={form.name}
              onChange={(name) => set({ name })}
              maxLength={LONGEST.name}
              autoCapitalize="words"
            />
            <WindowPick days={form.windowDays} onPick={(windowDays) => set({ windowDays })} />
          </>
        ) : null}
      </Part>

      <Part head="Part">
        <PickRow
          label="Part"
          options={partChoices(shop).map((name) => ({ value: name, label: name }))}
          chosen={form.part}
          onPick={(part) => set({ part })}
        />
        <Entry
          label="Or type it"
          icon="tag"
          value={form.part}
          onChange={(part) => set({ part })}
          maxLength={LONGEST.part}
        />
        <Entry
          label="Core charge"
          icon="money"
          sum={prefs.coin.symbol}
          value={form.charge}
          onChange={(charge) => set({ charge })}
          keyboardType={prefs.coin.places === 0 ? 'number-pad' : 'decimal-pad'}
          maxLength={14}
        />
      </Part>

      {core === undefined ? (
        <Part head="The old part is">
          <PickRow
            label="The old part is"
            options={[
              { value: 'job', label: 'On the job' },
              { value: 'van', label: 'In the van' },
            ]}
            chosen={form.start}
            onPick={(start) => set({ start })}
          />
        </Part>
      ) : null}

      <Part head="Return window">
        <DayEntry
          label="Bought on"
          day={form.bought}
          today={today}
          latest={today}
          onPick={(bought) => set({ bought })}
        />
        <PickRow
          label="Return by"
          options={[
            {
              value: 'window',
              label: end === null ? 'As supplier: open' : `By ${sayDay(end, today)}`,
              spoken:
                end === null
                  ? 'As the supplier, who has no window'
                  : `By ${sayDay(end, today)}, the window of the supplier`,
            },
            { value: 'typed', label: 'Other day' },
            { value: 'none', label: 'No window' },
          ]}
          chosen={form.by}
          onPick={(by) => set({ by })}
        />
        {form.by === 'typed' ? (
          <DayEntry
            label="Last day to return it"
            day={form.typed}
            today={today}
            earliest={form.bought}
            onPick={(typed) => set({ typed })}
          />
        ) : null}
      </Part>

      <Part head="To find it again">
        <Entry
          label="Receipt or invoice number"
          icon="receipt"
          value={form.receipt}
          onChange={(receipt) => set({ receipt })}
          maxLength={LONGEST.receipt}
          autoCapitalize="characters"
          autoCorrect={false}
        />
        <Entry
          label="Vehicle or job, only for you"
          icon="travel"
          value={form.job}
          onChange={(job) => set({ job })}
          maxLength={LONGEST.job}
        />
      </Part>
    </Page>
  );
}
