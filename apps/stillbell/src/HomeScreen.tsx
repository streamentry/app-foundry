import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { demoData, demoOn, demoRoute } from './demo';
import { MAX_MINUTES, MIN_MINUTES, PRESETS, formatMinutes, statsOf, todayKey } from './domain';
import { load, setDemo, updateSettings, useStore } from './store';
import { display, numeric, ui, useTone, type Tone } from './theme';
import { COLUMN, RoundButton, Stepper } from './ui';

function Stat({ t, icon, value, label }: { t: Tone; icon: 'timer' | 'flame' | 'moon'; value: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flexGrow: 1, flexBasis: 96, minWidth: 96, backgroundColor: t.card, borderRadius: 20, borderWidth: 1, borderColor: t.line, padding: 14, gap: 6 }}>
      <Icon name={icon} size={20} color={t.accent} />
      <Text maxFontSizeMultiplier={1.6} style={{ color: t.ink, fontSize: 24, fontWeight: '700', ...numeric }}>{value}</Text>
      <Text style={{ color: t.muted, fontSize: 13 }}>{label}</Text>
    </View>
  );
}

export default function HomeScreen() {
  const t = useTone();
  const router = useRouter();
  const { settings, log, saveError } = useStore();
  const [today, setToday] = useState(() => todayKey());

  useEffect(() => {
    if (demoOn()) {
      const d = demoData();
      setDemo(d.settings, d.log);
      const r = demoRoute();
      if (r) setTimeout(() => router.push(r as never), 300);
    } else void load();
  }, [router]);
  useFocusEffect(useCallback(() => { setToday(todayKey()); }, []));

  const stats = useMemo(() => statsOf(log, today), [log, today]);
  const begin = () => router.push('/session');

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ ...COLUMN, paddingHorizontal: 20, paddingTop: 8, flexDirection: 'row', alignItems: 'center' }}>
        <Text accessibilityRole="header" style={{ flex: 1, color: t.ink, fontSize: 30, fontWeight: '700', fontFamily: display }}>Stillbell</Text>
        <RoundButton t={t} icon="history" label="History" onPress={() => router.push('/history')} />
        <RoundButton t={t} icon="settings" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <ScrollView contentContainerStyle={{ ...COLUMN, padding: 20, gap: 22, paddingBottom: 40 }}>
        <View accessible accessibilityLabel={`Sit for ${formatMinutes(settings.minutes)}`} style={{ alignItems: 'center', paddingTop: 8 }}>
          <View style={{ width: 248, height: 248, borderRadius: 124, borderWidth: 10, borderColor: t.ringTrack, backgroundColor: t.card, alignItems: 'center', justifyContent: 'center' }}>
            <Text maxFontSizeMultiplier={1.2} adjustsFontSizeToFit numberOfLines={1} style={{ color: t.ink, fontSize: 76, lineHeight: 84, fontWeight: '300', ...numeric }}>{settings.minutes}</Text>
            <Text maxFontSizeMultiplier={1.6} style={{ color: t.muted, fontSize: 18, fontFamily: display }}>minutes</Text>
          </View>
        </View>

        <View style={{ alignItems: 'center', gap: 14 }}>
          <Stepper t={t} value={settings.minutes} min={MIN_MINUTES} max={MAX_MINUTES} text={`${settings.minutes} min`} spoken="Minutes" onChange={(v) => updateSettings({ minutes: v })} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            {PRESETS.map((m) => {
              const on = settings.minutes === m;
              return (
                <Pressable key={m} onPress={() => updateSettings({ minutes: m })} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${m} minutes`}
                  style={{ minHeight: 44, minWidth: 56, borderRadius: 22, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.accent : t.card, borderWidth: 1, borderColor: on ? t.accent : t.line }}>
                  <Text style={{ color: on ? t.onAccent : t.ink, fontSize: 16, fontWeight: '700', fontFamily: ui }}>{m}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable onPress={begin} accessibilityRole="button" accessibilityLabel={`Begin ${settings.minutes} minute sit`}
          style={({ pressed }) => ({ minHeight: 60, borderRadius: 30, backgroundColor: t.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? 0.9 : 1 })}>
          <Icon name="play" size={20} color={t.onAccent} />
          <Text maxFontSizeMultiplier={1.8} style={{ color: t.onAccent, fontSize: 19, fontWeight: '700', fontFamily: ui }}>Begin</Text>
        </Pressable>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Stat t={t} icon="timer" value={`${stats.minutesToday}`} label="min today" />
          <Stat t={t} icon="moon" value={`${stats.minutesWeek}`} label="min this week" />
          <Stat t={t} icon="flame" value={`${stats.streak}`} label={stats.streak === 1 ? 'day in a row' : 'days in a row'} />
        </View>
        {saveError ? (
          <View accessible accessibilityRole="alert" accessibilityLabel="Not saved. Your last change could not be saved on this device." style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 8 }}>
            <Icon name="warning" size={18} color={t.warn} />
            <Text style={{ color: t.warn, fontSize: 15, fontWeight: '600' }}>Not saved</Text>
            <Text style={{ color: t.muted, fontSize: 13 }}>Your last change is only in memory</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}
