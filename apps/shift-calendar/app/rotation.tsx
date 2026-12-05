import { useEffect, useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import {
  assertDateKey, dateKey, planRotation, ROTATIONS, type Shift,
} from '../src/domain/roster';
import { insertRotation, listShifts, remindersEnabled } from '../src/data/repository';
import { syncReminders } from '../src/services/reminders';
import { fullDate, readableError } from '../src/utils/presentation';
import { useSignalTheme } from '../src/ui/theme';
import { Action, PageHeader, styles } from '../src/ui/components';
import { hapticSelection, hapticSuccess } from '../src/ui/haptics';

function safeDate(value?: string): string {
  if (value) { try { assertDateKey(value); return value; } catch { /* use today */ } }
  return dateKey(new Date());
}

export default function RotationScreen() {
  const { p } = useSignalTheme();
  const { date } = useLocalSearchParams<{ date: string }>();
  const startDate = safeDate(typeof date === 'string' ? date : undefined);
  const [rotationId, setRotationId] = useState(ROTATIONS[0]!.id);
  const [days, setDays] = useState(28);
  const [dayStart, setDayStart] = useState('07:00');
  const [dayEnd, setDayEnd] = useState('19:00');
  const [nightStart, setNightStart] = useState('19:00');
  const [nightEnd, setNightEnd] = useState('07:00');
  const [existing, setExisting] = useState<Shift[]>([]);
  const [ready, setReady] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const records = await listShifts();
        if (active) { setExisting(records); setReady(true); setError(null); }
      } catch (failure) { if (active) { setReady(false); setError(readableError(failure)); } }
    };
    void load();
    return () => { active = false; };
  }, []);

  const plan = useMemo(() => {
    if (!ready) return null;
    try {
      return planRotation(startDate, rotationId, days, existing, {
        day: { start: dayStart, end: dayEnd },
        night: { start: nightStart, end: nightEnd },
      });
    } catch {
      return null;
    }
  }, [startDate, rotationId, days, existing, dayStart, dayEnd, nightStart, nightEnd, ready]);

  async function apply(): Promise<void> {
    if (!plan || !ready || applying) return;
    setApplying(true);
    setError(null);
    try {
      const count = await insertRotation(plan.additions);
      hapticSuccess();
      try {
        if (await remindersEnabled()) await syncReminders(await listShifts());
      } catch {
        Alert.alert('Schedule saved', 'The rotation was added, but some reminders could not be scheduled.');
      }
      Alert.alert('Rotation applied', count + ' days added. Existing entries were kept unchanged.');
      router.back();
    } catch (failure) {
      setError(readableError(failure));
    } finally {
      setApplying(false);
    }
  }

  const inputStyle = {
    color: p.ink, backgroundColor: p.surface, borderColor: p.border, borderWidth: 1,
    borderRadius: 9, paddingHorizontal: 14, minHeight: 50, fontSize: 18,
    fontVariant: ['tabular-nums'] as const,
  };
  const times: { label: string; value: string; set: (value: string) => void; icon: IconName }[] = [
    { label: 'Day start', value: dayStart, set: setDayStart, icon: 'sun' },
    { label: 'Day end', value: dayEnd, set: setDayEnd, icon: 'sun' },
    { label: 'Night start', value: nightStart, set: setNightStart, icon: 'moon' },
    { label: 'Night end', value: nightEnd, set: setNightEnd, icon: 'moon' },
  ];
  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: p.canvas }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <PageHeader p={p} eyebrow="REPEATING SCHEDULE" title="Set a rotation."
            subtitle={'Starts ' + fullDate(startDate)} />

          <View style={{ gap: 12 }}>
            {ROTATIONS.map((rotation) => {
              const active = rotation.id === rotationId;
              return (
                <Pressable
                  key={rotation.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    if (!active) hapticSelection();
                    setRotationId(rotation.id);
                  }}
                  style={{ padding: 16, gap: 8, minHeight: 78, borderRadius: 9, borderWidth: active ? 2 : 1,
                    borderColor: active ? p.accent : p.border, backgroundColor: active ? p.tint : p.surface }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Icon name="swap" size={20} color={active ? p.onTint : p.accent} weight="semibold" />
                    <Text style={{ color: active ? p.onTint : p.ink, fontSize: 18, fontWeight: '800' }}>{rotation.name}</Text>
                  </View>
                  <Text style={{ color: active ? p.onTint : p.muted, fontSize: 14, lineHeight: 20 }}>{rotation.description}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="calendar" size={19} color={p.accent} weight="semibold" />
              <Text style={{ color: p.ink, fontSize: 17, fontWeight: '800' }}>How far ahead?</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {[28, 56, 84].map((length) => (
                <Pressable key={length} accessibilityRole="radio" accessibilityState={{ selected: days === length }}
                  onPress={() => {
                    if (days !== length) hapticSelection();
                    setDays(length);
                  }}
                  style={{ flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 9,
                    backgroundColor: days === length ? p.accent : p.surface, borderWidth: 1, borderColor: days === length ? p.accent : p.border }}>
                  <Text style={{ fontWeight: '800', fontSize: 15, color: days === length ? p.onAccent : p.ink }}>{length} days</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="clock" size={19} color={p.accent} weight="semibold" />
              <Text style={{ color: p.ink, fontSize: 17, fontWeight: '800' }}>Hours · 24-hour</Text>
            </View>
            <Text style={{ color: p.muted, fontSize: 14, lineHeight: 21 }}>Applies to every new day. Edit any day later.</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {times.map((time) => (
                <View key={time.label} style={{ width: '47%', gap: 7 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Icon name={time.icon} size={15} color={p.muted} weight="semibold" />
                    <Text style={{ color: p.muted, fontSize: 13, fontWeight: '700' }}>{time.label}</Text>
                  </View>
                  <TextInput value={time.value} onChangeText={time.set} style={inputStyle} maxLength={5}
                    keyboardType="numbers-and-punctuation" autoCorrect={false}
                    accessibilityLabel={time.label + ', 24-hour HH:mm'} />
                </View>
              ))}
            </View>
          </View>

          <View style={{ padding: 16, borderColor: p.border, borderWidth: 1, backgroundColor: p.surface, gap: 10, borderRadius: 9 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="list" size={20} color={p.accent} weight="semibold" />
              <Text style={{ color: p.ink, fontSize: 19, fontWeight: '800' }}>Preview</Text>
            </View>
            {plan ? (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon name="addCircle" size={18} color={p.accent} />
                  <Text style={{ color: p.ink, fontSize: 16 }}>{plan.additions.length} entries added</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icon name="locked" size={18} color={p.muted} />
                  <Text style={{ color: p.muted, fontSize: 15 }}>{plan.skipped} existing days kept</Text>
                </View>
              </>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="warning" size={18} color={p.muted} />
                <Text style={{ color: p.muted, flex: 1 }}>Enter valid 24-hour times.</Text>
              </View>
            )}
            <Text style={{ color: p.muted, lineHeight: 20, fontSize: 13 }}>
              Existing entries are never replaced. No pay or breaks are calculated.
            </Text>
          </View>
          {error ? <Text accessibilityRole="alert" style={{ color: p.ink, padding: 12, borderColor: p.accent, borderWidth: 1 }}>{error}</Text> : null}
          <Action label={applying ? 'Applying…' : 'Add rotation'} icon="add" disabled={!plan || plan.additions.length === 0 || applying}
            p={p} onPress={() => { void apply(); }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
