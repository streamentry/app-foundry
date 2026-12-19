import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { dayKey } from './dates.ts';
import { demoData, demoOn, demoRoute } from './demo';
import {
  breakdown, budgetOf, CATEGORY_LABEL, currencyOf, dailyAverage, formatMoney, groupByDay, inMonth, monthLabel, monthOf, shiftMonth, total,
  type Currency, type Expense,
} from './domain';
import { compareMonths, type MonthCompare } from './compare';
import { CATEGORY_ICON, dayLabel } from './format';
import { hapticSelection } from './haptics';
import { MonthCompareLine } from './MonthCompare';
import { load, setDemo, useStore } from './store';
import { display, numeric, useTone, type Tone } from './theme';
import { Button, COLUMN, RoundButton } from './ui';
import { UndoBar } from './UndoBar';

type Row = { k: 'hero' } | { k: 'day'; day: string; minor: number } | { k: 'exp'; e: Expense } | { k: 'empty' };

function Glyph({ t, category }: { t: Tone; category: Expense['category'] }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: t.okTint, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={CATEGORY_ICON[category]} size={20} color={t.accent} />
    </View>
  );
}

function MonthBar({ t, month, atNow, onShift }: { t: Tone; month: string; atNow: boolean; onShift: (d: number) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <RoundButton t={t} icon="chevronLeft" label="Previous month" onPress={() => onShift(-1)} />
      <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 18, fontWeight: '700', fontFamily: display }}>{monthLabel(month)}</Text>
      <RoundButton t={t} icon="chevronRight" label="Next month" onPress={() => onShift(1)} disabled={atNow} />
    </View>
  );
}

function Hero({ t, cur, spent, limit, avg, compare }: { t: Tone; cur: Currency; spent: number; limit: number; avg: number; compare: MonthCompare | null }) {
  const b = budgetOf(spent, limit);
  const over = b.state === 'over';
  const fill = b.state === 'none' ? 0 : Math.min(1, b.used);
  const color = over ? t.warn : t.accent;
  return (
    <View style={{ backgroundColor: t.card, borderRadius: 24, borderWidth: 1, borderColor: t.line, padding: 20, gap: 14 }}>
      <View accessible accessibilityLabel={`Spent ${formatMoney(spent, cur)} this month`}>
        <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>SPENT</Text>
        <Text adjustsFontSizeToFit numberOfLines={1} style={{ color: t.ink, fontSize: 46, lineHeight: 54, fontWeight: '700', ...numeric }}>{formatMoney(spent, cur)}</Text>
      </View>
      {b.state === 'none' ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name="calendar" size={18} color={t.muted} />
          <Text style={{ color: t.muted, fontSize: 15 }}>{formatMoney(avg, cur)} a day</Text>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ height: 10, borderRadius: 5, backgroundColor: t.track, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(fill * 100)}%`, height: 10, borderRadius: 5, backgroundColor: color }} />
          </View>
          <View accessible accessibilityLabel={over ? `Over budget by ${formatMoney(-b.left, cur)}` : `${formatMoney(b.left, cur)} left of ${formatMoney(limit, cur)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={over ? 'warning' : b.state === 'near' ? 'soon' : 'ok'} size={18} color={color} />
            <Text style={{ color, fontSize: 16, fontWeight: '700' }}>{over ? `Over by ${formatMoney(-b.left, cur)}` : `${formatMoney(b.left, cur)} left`}</Text>
            <Text style={{ color: t.muted, fontSize: 15 }}>of {formatMoney(limit, cur)}</Text>
          </View>
        </View>
      )}
      <MonthCompareLine t={t} cur={cur} compare={compare} />
    </View>
  );
}

function Breakdown({ t, cur, list, month }: { t: Tone; cur: Currency; list: readonly Expense[]; month: string }) {
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= 1.35;
  const slices = breakdown(list, month);
  if (!slices.length) return null;
  const top = slices[0]?.minor ?? 1;
  return (
    <View style={{ backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 16, gap: 12 }}>
      {slices.slice(0, 5).map((s) => {
        const icon = <Icon name={CATEGORY_ICON[s.category]} size={18} color={t.accent} />;
        const bar = (
          <View style={[{ height: 8, borderRadius: 4, backgroundColor: t.track, overflow: 'hidden' }, stacked ? null : { flex: 1 }]}>
            <View style={{ width: `${Math.max(4, Math.round((s.minor / top) * 100))}%`, height: 8, borderRadius: 4, backgroundColor: t.accent }} />
          </View>
        );
        return (
          <View key={s.category} accessible accessibilityLabel={`${CATEGORY_LABEL[s.category]}, ${formatMoney(s.minor, cur)}, ${Math.round(s.share * 100)} percent`} style={stacked ? { gap: 6 } : { flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {stacked ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  {icon}
                  <Text style={{ flex: 1, color: t.ink, fontSize: 15 }}>{CATEGORY_LABEL[s.category]}</Text>
                  <Text style={{ textAlign: 'right', color: t.ink, fontSize: 15, fontWeight: '600', ...numeric }}>{formatMoney(s.minor, cur)}</Text>
                </View>
                {bar}
              </>
            ) : (
              <>
                {icon}
                <Text style={{ width: 76, color: t.ink, fontSize: 15 }}>{CATEGORY_LABEL[s.category]}</Text>
                {bar}
                <Text style={{ minWidth: 70, textAlign: 'right', color: t.ink, fontSize: 15, fontWeight: '600', ...numeric }}>{formatMoney(s.minor, cur)}</Text>
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

function ExpenseRow({ t, cur, e, onOpen }: { t: Tone; cur: Currency; e: Expense; onOpen: () => void }) {
  const label = e.note || CATEGORY_LABEL[e.category];
  return (
    <Pressable onPress={onOpen} accessibilityRole="button" accessibilityLabel={`${label}, ${CATEGORY_LABEL[e.category]}, ${formatMoney(e.minor, cur)}. Edit`}
      style={({ pressed }) => ({ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, backgroundColor: pressed ? t.okTint : t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line })}>
      <Glyph t={t} category={e.category} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: t.ink, fontSize: 17, fontWeight: '600' }}>{label}</Text>
        {e.note ? <Text numberOfLines={1} style={{ color: t.muted, fontSize: 14 }}>{CATEGORY_LABEL[e.category]}</Text> : null}
      </View>
      <Text style={{ color: t.ink, fontSize: 17, fontWeight: '700', ...numeric }}>{formatMoney(e.minor, cur)}</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const t = useTone();
  const router = useRouter();
  const { ready, expenses, settings } = useStore();
  const [today, setToday] = useState(() => dayKey(new Date()));
  const [month, setMonth] = useState(() => monthOf(dayKey(new Date())));
  const cur = currencyOf(settings.currency);

  useEffect(() => {
    if (demoOn()) {
      const d = demoData();
      setDemo(d.expenses, d.settings);
      const r = demoRoute();
      if (r) setTimeout(() => router.push(r as never), 300);
    } else void load();
  }, [router]);
  useFocusEffect(useCallback(() => { setToday(dayKey(new Date())); }, []));

  const atNow = month >= monthOf(today);
  const spent = useMemo(() => total(inMonth(expenses, month)), [expenses, month]);
  const compare = useMemo(() => compareMonths(expenses, month, today), [expenses, month, today]);
  const rows = useMemo<Row[]>(() => {
    const groups = groupByDay(expenses, month);
    const out: Row[] = [{ k: 'hero' }];
    if (!groups.length) out.push({ k: 'empty' });
    for (const g of groups) { out.push({ k: 'day', day: g.day, minor: g.minor }); for (const e of g.items) out.push({ k: 'exp', e }); }
    return out;
  }, [expenses, month]);

  const shift = (d: number) => { hapticSelection(); setMonth((m) => { const n = shiftMonth(m, d); return n > monthOf(today) ? m : n; }); };
  const add = () => router.push('/add');

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ ...COLUMN, paddingHorizontal: 20, paddingTop: 8, flexDirection: 'row', alignItems: 'center' }}>
        <Text accessibilityRole="header" style={{ flex: 1, color: t.ink, fontSize: 30, fontWeight: '700', fontFamily: display }}>Spendbook</Text>
        <RoundButton t={t} icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      {!ready ? null : (
        <FlashList
          data={rows}
          keyExtractor={(r) => (r.k === 'exp' ? r.e.id : r.k === 'day' ? `d-${r.day}` : r.k)}
          getItemType={(r) => r.k}
          contentContainerStyle={{ ...COLUMN, paddingHorizontal: 16, paddingBottom: 100 }}
          renderItem={({ item }) => {
            if (item.k === 'hero') {
              return (
                <View style={{ gap: 12, paddingBottom: 8 }}>
                  <MonthBar t={t} month={month} atNow={atNow} onShift={shift} />
                  <Hero t={t} cur={cur} spent={spent} limit={settings.budget} avg={dailyAverage(spent, month, today)} compare={compare} />
                  <Breakdown t={t} cur={cur} list={expenses} month={month} />
                </View>
              );
            }
            if (item.k === 'empty') {
              return (
                <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36 }}>
                  <Icon name="receipt" size={52} color={t.accent} />
                  <Text style={{ color: t.ink, fontSize: 22, fontWeight: '700', fontFamily: display }}>Nothing spent yet</Text>
                  <Text style={{ color: t.muted, fontSize: 16, textAlign: 'center' }}>Add an expense to see this month at a glance.</Text>
                </View>
              );
            }
            if (item.k === 'day') {
              return (
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 6, paddingHorizontal: 4 }}>
                  <Text accessibilityRole="header" style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>{dayLabel(item.day, today).toUpperCase()}</Text>
                  <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700', ...numeric }}>{formatMoney(item.minor, cur)}</Text>
                </View>
              );
            }
            return <View style={{ paddingBottom: 8 }}><ExpenseRow t={t} cur={cur} e={item.e} onOpen={() => router.push({ pathname: '/add', params: { id: item.e.id } })} /></View>;
          }}
        />
      )}
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', paddingBottom: 24 }}>
        <SafeAreaView edges={['bottom']} style={{ alignItems: 'center', alignSelf: 'stretch', gap: 12, paddingHorizontal: 16 }}>
          <View style={{ ...COLUMN }}><UndoBar t={t} /></View>
          <Button t={t} icon="add" label="Add expense" onPress={add} />
        </SafeAreaView>
      </View>
    </SafeAreaView>
  );
}
