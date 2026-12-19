import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { formatMinutes, todayKey } from '../src/domain';
import { recentSits, weekColumns, weekdayLetter, weekdayName, type DayColumn } from '../src/history';
import { useStore } from '../src/store';
import { display, numeric, ui, useTone, type Tone } from '../src/theme';
import { COLUMN, Section } from '../src/ui';

function WeekChart({ t, week }: { t: Tone; week: DayColumn[] }) {
  const max = Math.max(1, ...week.map((c) => c.minutes));
  const spoken = week.map((c) => `${weekdayName(c.day)} ${c.minutes} min`).join(', ');
  return (
    <View accessible accessibilityLabel={`This week: ${spoken}`} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {week.map((c) => {
        const h = c.minutes > 0 ? Math.max(4, Math.round((c.minutes / max) * 120)) : 0;
        return (
          <View key={c.day} style={{ width: 28, alignItems: 'center', gap: 8 }}>
            <View style={{ width: 28, height: 120, borderRadius: 14, backgroundColor: t.ringTrack, justifyContent: 'flex-end', overflow: 'hidden' }}>
              <View style={{ width: 28, height: h, borderRadius: 14, backgroundColor: c.isToday ? t.accent : t.ring, opacity: c.isToday ? 1 : 0.7 }} />
            </View>
            <Text style={{ color: t.muted, fontSize: 13, fontFamily: display }}>{weekdayLetter(c.day)}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function HistoryScreen() {
  const t = useTone();
  const router = useRouter();
  const { log } = useStore();

  const week = useMemo(() => weekColumns(log, todayKey()), [log]);
  const sits = useMemo(() => recentSits(log, 30), [log]);
  const total = week.reduce((sum, c) => sum + c.minutes, 0);
  const box = { backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line };

  if (log.length === 0) {
    return (
      <ScrollView contentContainerStyle={{ ...COLUMN, padding: 16, gap: 24, flexGrow: 1, justifyContent: 'center' }}>
        <View style={{ alignItems: 'center', gap: 16, paddingVertical: 48 }}>
          <Icon name="history" size={56} color={t.accent} />
          <Text accessibilityRole="header" style={{ color: t.ink, fontSize: 22, fontFamily: display, textAlign: 'center' }}>No sits yet</Text>
          <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>Your sits will appear here.</Text>
          <Pressable
            onPress={() => router.replace('/session')} accessibilityRole="button" accessibilityLabel="Begin"
            style={({ pressed }) => ({ minHeight: 56, borderRadius: 28, paddingHorizontal: 28, marginTop: 8, backgroundColor: t.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: pressed ? 0.9 : 1 })}>
            <Icon name="play" size={20} color={t.onAccent} />
            <Text style={{ color: t.onAccent, fontSize: 19, fontWeight: '700', fontFamily: ui }}>Begin</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 16, gap: 24 }}>
      <Section t={t} title="This week">
        <View style={{ ...box, padding: 16, gap: 14 }}>
          <WeekChart t={t} week={week} />
          <Text style={{ color: t.muted, fontSize: 15, textAlign: 'center' }}>{`${total} min this week`}</Text>
        </View>
      </Section>

      <Section t={t} title="Recent">
        <View style={{ ...box, overflow: 'hidden' }}>
          {sits.map((e, i) => {
            const when = new Date(`${e.day}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
            const state = e.completed ? 'Complete' : 'Ended early';
            const dur = formatMinutes(e.seconds / 60);
            return (
              <View key={e.id}>
                {i > 0 ? <View style={{ height: 1, backgroundColor: t.line }} /> : null}
                <View accessible accessibilityLabel={`${dur}, ${when}, ${state}`}
                  style={{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Icon name={e.completed ? 'done' : 'stop'} size={20} color={e.completed ? t.accent : t.muted} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: t.ink, fontSize: 17, ...numeric }}>{dur}</Text>
                    <Text style={{ color: t.muted, fontSize: 13 }}>{`${when} · ${state}`}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </Section>
    </ScrollView>
  );
}
