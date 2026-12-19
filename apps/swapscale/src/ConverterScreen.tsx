import { useCallback, useEffect, useMemo, useRef } from 'react';
import { AppState, Pressable, ScrollView, Text, View, useColorScheme, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import * as StoreReview from 'expo-store-review';
import { Icon, type IconName } from '@foundry/icons';
import { convert, formatNumber, type Converted } from './convert';
import { demoShot, demoState } from './demo';
import { hapticSelection } from './haptics';
import { isRTL, numberSymbols, t } from './i18n';
import { displayEntry, entryValue, type Key } from './entry';
import { Keypad } from './Keypad';
import { recordCompletion, reserveAttempt, reviewDue } from './review';
import { currentPair, pressKey, selectCategory, selectUnit, swap, type ConverterState } from './state';
import { flush, getReviewLog, isDemo, load, saveReviewLog, setDemo, update, useStore } from './store';
import { dark, light, numberText, type Ink } from './theme';
import { IconButton, SymbolTile } from './ui';
import { CATEGORIES, category, unit, type CategoryId, type UnitId } from './units';

const CATEGORY_ICON: Readonly<Record<CategoryId, IconName>> = {
  length: 'ruler', mass: 'weight', volume: 'drop', temperature: 'thermometer', area: 'area', speed: 'gauge',
  time: 'clock', data: 'data', pressure: 'pressure', energy: 'bolt', fuel: 'fuel',
};

/** Idle time after the last change before a conversion counts as completed (for the review request). */
const SETTLE_MS = 6000;

function shown(result: Converted, digits: number): { text: string; spoken: string } {
  return result.kind === 'value' ? formatNumber(result.value, digits, numberSymbols) : { text: '—', spoken: t.noValue };
}

function CategoryRail({ ink, active, onPick }: { ink: Ink; active: CategoryId; onPick: (id: CategoryId) => void }) {
  const scroller = useRef<ScrollViewInstance>(null);
  const spans = useRef(new Map<CategoryId, { x: number; width: number }>());
  const railWidth = useRef(0);
  // Keep the selected chip in view (a restored category can sit past the screen edge).
  const reveal = useCallback(() => {
    const span = spans.current.get(active);
    if (!span || !railWidth.current) return;
    scroller.current?.scrollTo({ x: Math.max(0, span.x - (railWidth.current - span.width) / 2), animated: false });
  }, [active]);
  useEffect(reveal, [reveal]);
  return (
    <ScrollView ref={scroller} horizontal showsHorizontalScrollIndicator={false} accessibilityLabel={t.categories}
      onLayout={(e) => { railWidth.current = e.nativeEvent.layout.width; reveal(); }}
      contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 4 }}>
      {CATEGORIES.map((c) => {
        const on = c.id === active;
        return (
          <Pressable key={c.id} onPress={() => onPick(c.id)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            accessibilityLabel={t.category[c.id]}
            onLayout={(e) => { spans.current.set(c.id, { x: e.nativeEvent.layout.x, width: e.nativeEvent.layout.width }); if (on) reveal(); }}
            style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, flexDirection: 'row', alignItems: 'center', gap: 8,
              backgroundColor: on ? ink.ink : pressed ? ink.keyPressed : ink.plate, borderWidth: 1, borderColor: on ? ink.ink : ink.rule })}>
            <Icon name={CATEGORY_ICON[c.id]} size={18} color={on ? ink.ground : ink.muted} />
            <Text maxFontSizeMultiplier={1.4} style={{ color: on ? ink.ground : ink.ink, fontSize: 15, fontWeight: on ? '700' : '500' }}>{t.category[c.id]}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

interface PlateProps {
  ink: Ink; side: 'from' | 'to'; unitId: UnitId; text: string; spoken: string; onPress: () => void; status?: string | null;
}

function Plate({ ink, side, unitId, text, spoken, onPress, status }: PlateProps) {
  const target = side === 'to';
  const u = unit(unitId);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={t.plateSpoken(target ? t.to : t.from, t.unit[unitId], spoken)}
      accessibilityHint={t.changeUnit}
      // The swap disc overlaps the seam by 24 pt, so each plate keeps 30 pt clear on that side.
      style={({ pressed }) => ({ paddingHorizontal: 16, paddingTop: target ? 30 : 14, paddingBottom: target ? 14 : 30, gap: 6,
        backgroundColor: pressed ? ink.plateRaised : ink.plate })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <SymbolTile ink={ink} active={target}>
          <Text maxFontSizeMultiplier={1.3} style={{ color: target ? ink.onSignal : ink.ink, fontSize: 15, fontWeight: '700' }}>{u.symbol}</Text>
        </SymbolTile>
        <Text numberOfLines={1} style={{ flex: 1, color: ink.muted, fontSize: 15, fontWeight: '600' }}>
          {(target ? t.to : t.from).toLocaleUpperCase()} · {t.unit[unitId]}
        </Text>
        <Icon name="chevronDown" size={16} color={ink.muted} />
      </View>
      <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.4} maxFontSizeMultiplier={1.3}
        style={{ color: target ? ink.signal : ink.ink, fontSize: target ? 46 : 40, fontWeight: target ? '700' : '600',
          textAlign: isRTL ? 'left' : 'right', writingDirection: 'ltr', ...numberText }}>
        {text}
      </Text>
      {status ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end' }}>
          <Icon name="warning" size={16} color={ink.warn} />
          <Text style={{ color: ink.warn, fontSize: 14, fontWeight: '600' }}>{status}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function Ladder({ ink, state, onPick }: { ink: Ink; state: ConverterState; onPick: (id: UnitId) => void }) {
  const pair = currentPair(state);
  const value = entryValue(state.entry);
  const rows = category(state.category).units.filter((u) => u.id !== pair.from);
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ color: ink.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1, paddingHorizontal: 4 }}>
        {t.allUnits.toLocaleUpperCase()}
      </Text>
      <View style={{ backgroundColor: ink.plate, borderRadius: 18, borderWidth: 1, borderColor: ink.rule, overflow: 'hidden' }}>
        {rows.map((u, i) => {
          const on = u.id === pair.to;
          const out = shown(convert(value, pair.from, u.id), state.precision);
          return (
            <Pressable key={u.id} onPress={() => onPick(u.id)} accessibilityRole="button" accessibilityState={{ selected: on }}
              accessibilityLabel={t.ladderRow(t.unit[u.id], out.spoken, on)} accessibilityHint={on ? undefined : t.useAsTarget}
              style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 12, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12,
                backgroundColor: on ? ink.signalWash : pressed ? ink.keyPressed : 'transparent', borderTopWidth: i ? 1 : 0, borderColor: ink.rule })}>
              <SymbolTile ink={ink} active={on}>
                <Text maxFontSizeMultiplier={1.3} style={{ color: on ? ink.onSignal : ink.ink, fontSize: 14, fontWeight: '700' }}>{u.symbol}</Text>
              </SymbolTile>
              <Text numberOfLines={2} style={{ flex: 1, color: ink.ink, fontSize: 15 }}>{t.unit[u.id]}</Text>
              <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.4}
                style={{ maxWidth: '50%', color: on ? ink.signal : ink.ink, fontSize: 17, fontWeight: on ? '700' : '500', writingDirection: 'ltr', ...numberText }}>
                {out.text}
              </Text>
              {on ? <Icon name="check" size={18} color={ink.signal} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ConverterScreen() {
  const ink = useColorScheme() === 'dark' ? dark : light;
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const { ready, converter: state } = useStore();
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const counted = useRef(false);

  useEffect(() => {
    const shot = demoShot();
    if (shot) setDemo(demoState(shot)); else void load();
    if (shot === 'settings') setTimeout(() => router.push('/settings'), 300);
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') counted.current = false;
      else flush();
    });
    return () => { sub.remove(); if (settleTimer.current) clearTimeout(settleTimer.current); };
  }, [router]);

  /** Counts a settled conversion once per foreground session and asks for a review when it is due. */
  const settle = useCallback(() => {
    if (counted.current || isDemo()) return;
    counted.current = true;
    const now = Date.now();
    const version = Constants.expoConfig?.version ?? '0';
    let log = recordCompletion(getReviewLog(), now);
    const due = reviewDue(log, version, now);
    if (due) log = reserveAttempt(log, version, now);
    saveReviewLog(log);
    if (due) {
      void StoreReview.isAvailableAsync()
        .then((ok) => (ok ? StoreReview.requestReview() : undefined))
        .catch(() => undefined);
    }
  }, []);

  const apply = useCallback((next: ConverterState) => {
    update(next);
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(settle, SETTLE_MS);
  }, [settle]);

  const stateRef = useRef(state);
  stateRef.current = state;
  const onKey = useCallback((key: Key) => apply(pressKey(stateRef.current, key)), [apply]);

  const pair = currentPair(state);
  const result = useMemo(() => convert(entryValue(state.entry), pair.from, pair.to), [state.entry, pair.from, pair.to]);
  const out = shown(result, state.precision);
  const typed = displayEntry(state.entry, numberSymbols.decimal, numberSymbols.group);
  const status = result.kind === 'value' && result.belowAbsoluteZero ? t.belowAbsoluteZero : result.kind === 'none' ? t.noValue : null;

  const wide = width > height && width >= 640;
  const keyHeight = Math.max(44, Math.min(60, Math.floor((wide ? height - 120 : height * 0.36) / 4) - 8));
  const pick = (side: 'from' | 'to') => router.push({ pathname: '/units', params: { side } });

  if (!ready) return <View style={{ flex: 1, backgroundColor: ink.ground }} />;

  const plates = (
    <View style={{ borderRadius: 22, borderWidth: 1, borderColor: ink.rule, backgroundColor: ink.plate,
      shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2 }}>
      <View style={{ borderTopLeftRadius: 22, borderTopRightRadius: 22, overflow: 'hidden' }}>
        <Plate ink={ink} side="from" unitId={pair.from} text={typed} spoken={typed} onPress={() => pick('from')} />
      </View>
      <View style={{ height: 1, backgroundColor: ink.rule, zIndex: 2, elevation: 3 }}>
        {/* The swap disc sits on the seam between the plates: the one control that ties them together. */}
        <View style={{ position: 'absolute', start: 16, top: -24, width: 48, height: 48, borderRadius: 24, backgroundColor: ink.signal,
          borderWidth: 3, borderColor: ink.plate, alignItems: 'center', justifyContent: 'center', zIndex: 2 }}>
          <IconButton ink={ink} icon="swapVertical" label={t.swap} tone={ink.onSignal} size={20}
            onPress={() => { hapticSelection(); apply(swap(state)); }} />
        </View>
      </View>
      <View style={{ borderBottomLeftRadius: 22, borderBottomRightRadius: 22, overflow: 'hidden' }}>
        <Plate ink={ink} side="to" unitId={pair.to} text={out.text} spoken={out.spoken} status={status} onPress={() => pick('to')} />
      </View>
    </View>
  );

  const ladder = <Ladder ink={ink} state={state} onPick={(id) => { hapticSelection(); apply(selectUnit(state, 'to', id)); }} />;
  const keypad = <Keypad ink={ink} signed={category(state.category).signed} onKey={onKey} keyHeight={keyHeight} />;

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: ink.ground }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingEnd: 8 }}>
        <View style={{ flex: 1 }}>
          <CategoryRail ink={ink} active={state.category} onPick={(id) => { hapticSelection(); apply(selectCategory(state, id)); }} />
        </View>
        <IconButton ink={ink} icon="settings" label={t.openSettings} onPress={() => router.push('/settings')} />
      </View>
      {wide ? (
        <View style={{ flex: 1, flexDirection: 'row', gap: 16, padding: 16 }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 20 }}>{plates}{ladder}</ScrollView>
          <View style={{ width: Math.min(420, width * 0.42), justifyContent: 'flex-end' }}>{keypad}</View>
        </View>
      ) : (
        <View style={{ flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 20, padding: 16, paddingTop: 12 }}>{plates}{ladder}</ScrollView>
          <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, borderTopWidth: 1, borderColor: ink.rule, backgroundColor: ink.ground }}>
            {keypad}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}
