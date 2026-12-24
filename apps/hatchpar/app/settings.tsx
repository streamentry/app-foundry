import { useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { act } from '../src/act.ts';
import { h24 } from '../src/clock.ts';
import { clockText } from '../src/domain/amount.ts';
import type { NudgeKind } from '../src/domain/nudges.ts';
import { CUSHIONS, setCushion } from '../src/domain/truck.ts';
import { LINKS } from '../src/links.ts';
import { go } from '../src/nav.ts';
import { clearExports, pickBackup, shareBackup, shareCSV } from '../src/services/files.ts';
import { clearDelivered, refreshNudge, requestNudgePermission } from '../src/services/nudges.ts';
import { eraseTruck, getSnapshot, saveDraft, setSettings, setTruck, useTruck } from '../src/store.ts';
import { Card, Chips, Heading, Label } from '../src/ui/kit.tsx';
import { notSaved } from '../src/ui/notSaved.ts';
import { sides, useInk } from '../src/ui/theme.ts';
import { Glyph, Text } from '../src/ui/type.tsx';

const HOURS = [12, 15, 17, 19, 20] as const;
const count = (n: number, one: string): string => `${n} ${n === 1 ? one : `${one}s`}`;

export default function SettingsScreen() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { truck, settings, blocked, unreadable, aside } = useTruck();
  const [busy, setBusy] = useState(false);
  const empty = truck.items.length + truck.pitches.length + truck.days.length === 0;
  const { nudges } = settings;

  const run = async (work: () => Promise<void>): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try { await work(); } catch (e) { Alert.alert('That did not work', e instanceof Error ? e.message : 'Try again.'); } finally { setBusy(false); }
  };
  const nudge = async (key: NudgeKind, on: boolean): Promise<void> => {
    if (on && !(await requestNudgePermission())) {
      Alert.alert('Notifications are off', 'Allow them for Hatchpar in system settings.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Open settings', onPress: () => void Linking.openSettings() }]);
      return;
    }
    const s = getSnapshot().settings;
    setSettings({ ...s, nudgeAsked: true, nudges: { ...s.nudges, [key]: on } });
    refreshNudge();
  };
  const spare = (cushion: number): void => { if (act((t) => setCushion(t, cushion))) setSettings({ ...getSnapshot().settings, cushion }); };
  const restore = (): Promise<void> => run(async () => {
    const file = await pickBackup();
    if (!file) return;
    const apply = (): boolean => {
      if (!setTruck(file)) { notSaved(); return false; }
      saveDraft(null);
      clearDelivered();
      refreshNudge();
      return true;
    };
    const has = `${count(file.items.length, 'item')} and ${count(file.days.length, 'day')}`;
    if (empty) { if (apply()) Alert.alert('Restored', has); return; }
    Alert.alert('Replace everything here?', `The backup has ${has}. The ${count(truck.items.length, 'item')} and ${count(truck.days.length, 'day')} on this device will be removed.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Replace', style: 'destructive', onPress: () => { apply(); } }]);
  });
  const erase = (): void => Alert.alert('Delete everything?', `${aside ? 'This includes data that could not be read. ' : ''}Menu, pitches and days go. This cannot be undone. Save a backup first if you may want them again.`, [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete all', style: 'destructive', onPress: () => { if (eraseTruck()) { clearDelivered(); refreshNudge(); void run(async () => clearExports()); } else notSaved(); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, ...sides(inset), paddingBottom: inset.bottom + 24, gap: 26 }}>
      <Section title="Spare on every list">
        <Chips name="Spare on every list" value={settings.cushion} onChange={spare} choices={CUSHIONS.map((c) => ({ value: c as number, label: c === 0 ? 'None' : `${c}%` }))} />
      </Section>
      {truck.pitches.length > 0 ? (
        <Section title="Pitches">
          <Card style={{ paddingVertical: 2 }}>
            {truck.pitches.map((x, i) => <Row key={x.id} icon="location" label={x.name} onPress={() => go({ pathname: '/pitch-form', params: { id: x.id } })} link last={i === truck.pitches.length - 1} />)}
          </Card>
        </Section>
      ) : null}
      <Section title="Reminders">
        <Card style={{ gap: 6, paddingVertical: 8 }}>
          <Toggle icon="check" label="Count leftovers" value={nudges.close} onChange={(v) => void nudge('close', v)} />
          <Toggle icon="calendar" label="Plan a usual day" value={nudges.plan} onChange={(v) => void nudge('plan', v)} />
          <Toggle icon="empty" label="Ran out twice running" value={nudges.short} onChange={(v) => void nudge('short', v)} />
        </Card>
        {nudges.plan || nudges.short ? (
          <View style={{ gap: 8 }}>
            <Label>Time for the last two</Label>
            <Chips name="Time of day" value={nudges.hour} onChange={(hour) => { setSettings({ ...settings, nudges: { ...nudges, hour } }); refreshNudge(); }} choices={HOURS.map((h) => ({ value: h as number, label: clockText(h * 60, h24) }))} />
          </View>
        ) : null}
      </Section>
      <Section title="Your data">
        <Card style={{ paddingVertical: 2 }}>
          <Row icon="exportTable" label="Export CSV" onPress={() => void run(() => shareCSV(truck))} disabled={!truck.days.some((d) => d.closedAt !== null) || busy} />
          <Row icon="archive" label="Save backup" onPress={() => void run(() => shareBackup(truck))} disabled={empty || busy} />
          <Row icon="restore" label="Restore backup" onPress={() => void restore()} disabled={busy || blocked} />
          <Row icon="delete" label="Delete everything" onPress={erase} disabled={blocked || (empty && unreadable === 0 && !aside)} danger last />
        </Card>
        <Text style={{ color: p.muted, fontSize: 14 }}>Your lists stay on this device unless you share them.</Text>
      </Section>
      <Section title="About">
        <Card style={{ paddingVertical: 2 }}>
          <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.ready, border: p.rule, surface: p.card }} locale="en" />
          <Row icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy).catch(() => undefined)} link />
          <Row icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support).catch(() => undefined)} link />
          <Row icon="document" label="Terms" onPress={() => void Linking.openURL(LINKS.terms).catch(() => undefined)} link last />
        </Card>
        <Text style={{ color: p.muted, fontSize: 14 }}>Hatchpar {Constants.expoConfig?.version ?? ''}</Text>
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <View style={{ gap: 10 }}><Heading>{title}</Heading>{children}</View>;
}

function Toggle({ icon, label, value, onChange }: { icon: IconName; label: string; value: boolean; onChange: (v: boolean) => void }) {
  const p = useInk();
  return (
    <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Glyph name={icon} size={20} color={p.ink} />
      <Text style={{ flex: 1, color: p.ink, fontSize: 17 }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} style={{ alignSelf: 'center' }} trackColor={{ true: p.ready, false: p.rule }} />
    </View>
  );
}

function Row({ icon, label, onPress, disabled, danger, last, link }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; danger?: boolean; last?: boolean; link?: boolean }) {
  const p = useInk();
  const color = danger ? p.out : p.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: disabled ? 0.45 : 1, backgroundColor: pressed ? p.press : 'transparent', borderBottomWidth: last ? 0 : 1, borderColor: p.rule })}>
      <Glyph name={icon} size={20} color={color} />
      <Text style={{ flex: 1, color, fontSize: 17 }}>{label}</Text>
      {link ? <Glyph name="chevronRight" size={15} color={p.muted} /> : null}
    </Pressable>
  );
}
