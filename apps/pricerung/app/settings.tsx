import { useState, type ReactNode } from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { CURRENCIES, currencyOf } from '../src/domain/money.ts';
import { STALE_CHOICES } from '../src/domain/settings.ts';
import { LINKS } from '../src/links.ts';
import { clearExports, pickBackup, shareBackup, shareCSV } from '../src/services/files.ts';
import { clearDelivered, refreshNudge, requestNudgePermission } from '../src/services/nudges.ts';
import { eraseBook, getSnapshot, setBook, setSettings, useBook } from '../src/store.ts';
import { notSaved } from '../src/ui/notSaved.ts';
import { Glyph, Text } from '../src/ui/type.tsx';
import { Heading, LabelCard, Note, Stamps } from '../src/ui/kit.tsx';
import { sides, useInk } from '../src/ui/theme.ts';

const HOURS = [8, 10, 14, 17, 20] as const;
const hourLabel = (h: number): string => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`;

export default function SettingsScreen() {
  const p = useInk();
  const inset = useSafeAreaInsets();
  const { book, currency, settings, blocked, unreadable, aside } = useBook();
  const [busy, setBusy] = useState(false);
  const priced = book.items.some((i) => i.quotes.length > 0);

  const run = async (work: () => Promise<void>): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try { await work(); } catch (e) { Alert.alert('That did not work', e instanceof Error ? e.message : 'Try again.'); } finally { setBusy(false); }
  };
  const nudge = async (key: 'stale' | 'close', on: boolean): Promise<void> => {
    if (on && !(await requestNudgePermission())) {
      Alert.alert('Notifications are off', 'Allow them for Pricerung in system settings.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Open settings', onPress: () => void Linking.openSettings() }]);
      return;
    }
    const s = getSnapshot().settings;
    setSettings({ ...s, nudgeAsked: true, nudges: { ...s.nudges, [key]: on } });
    refreshNudge();
  };
  const restore = (): Promise<void> => run(async () => {
    const file = await pickBackup();
    if (!file) return;
    const code = file.currency && CURRENCIES.some((c) => c.code === file.currency) ? file.currency : currency;
    const apply = (): boolean => {
      if (!setBook(file.book, code)) { notSaved(); return false; }
      clearDelivered();
      refreshNudge();
      return true;
    };
    const count = `${file.book.items.length} ${file.book.items.length === 1 ? 'item' : 'items'}`;
    if (book.items.length === 0) { if (apply()) Alert.alert('Restored', count); return; }
    Alert.alert('Replace your price book?', `The backup has ${count}. Your ${book.items.length} current ${book.items.length === 1 ? 'item' : 'items'} will be removed.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Replace', style: 'destructive', onPress: () => { apply(); } }]);
  });
  const erase = (): void => Alert.alert('Delete every item?', `${aside ? 'This includes the price book that could not be read. ' : ''}This cannot be undone. Save a backup first if you may want them again.`, [
    { text: 'Cancel', style: 'cancel' }, { text: 'Delete all', style: 'destructive', onPress: () => { if (eraseBook()) { clearDelivered(); refreshNudge(); void run(async () => clearExports()); } else notSaved(); } },
  ]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, ...sides(inset), paddingBottom: inset.bottom + 24, gap: 26 }}>
      <Section title="Currency">
        {priced ? <Note tone="muted">{`${currency}. Fixed while there are prices.`}</Note> : <Stamps name="Currency" value={currency} onChange={(c) => { if (!setBook(book, c)) notSaved(); }} choices={CURRENCIES.map((c) => ({ value: c.code, label: c.code }))} />}
      </Section>
      <Section title="Mark prices old after">
        <Stamps name="Mark prices old after" value={settings.staleDays} onChange={(staleDays) => { setSettings({ ...settings, staleDays }); refreshNudge(); }} choices={STALE_CHOICES.map((d) => ({ value: d as number, label: `${d} days` }))} />
      </Section>
      <Section title="Price checks">
        <LabelCard style={{ gap: 6 }}>
          <Toggle icon="clock" label="A winning price is old" value={settings.nudges.stale} onChange={(v) => void nudge('stale', v)} />
          <Toggle icon="scale" label="Two suppliers nearly tie" value={settings.nudges.close} onChange={(v) => void nudge('close', v)} />
        </LabelCard>
        {settings.nudges.stale || settings.nudges.close ? <Stamps name="Time of day" value={settings.nudges.hour} onChange={(hour) => { setSettings({ ...settings, nudges: { ...settings.nudges, hour } }); refreshNudge(); }} choices={HOURS.map((h) => ({ value: h as number, label: hourLabel(h) }))} /> : null}
      </Section>
      <Section title="Your data">
        <LabelCard style={{ paddingVertical: 2 }}>
          <Row icon="exportTable" label="Export CSV" onPress={() => void run(() => shareCSV(book, currencyOf(currency)))} disabled={!priced || busy} />
          <Row icon="archive" label="Save backup" onPress={() => void run(() => shareBackup(book, currency))} disabled={book.items.length === 0 || busy} />
          <Row icon="restore" label="Restore backup" onPress={() => void restore()} disabled={busy || blocked} />
          <Row icon="delete" label="Delete everything" onPress={erase} disabled={blocked || (book.items.length === 0 && unreadable === 0 && !aside)} danger last />
        </LabelCard>
        <Text style={{ color: p.muted, fontSize: 14 }}>Prices stay on this device unless you share them.</Text>
      </Section>
      <Section title="About">
        <LabelCard style={{ paddingVertical: 2 }}>
          <TelemetryConsentToggle p={{ ink: p.ink, muted: p.muted, accent: p.best, border: p.rule, surface: p.label }} locale="en" />
          <Row icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy).catch(() => undefined)} link />
          <Row icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support).catch(() => undefined)} link />
          <Row icon="document" label="Terms" onPress={() => void Linking.openURL(LINKS.terms).catch(() => undefined)} link last />
        </LabelCard>
        <Text style={{ color: p.muted, fontSize: 14 }}>Pricerung {Constants.expoConfig?.version ?? ''}</Text>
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
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} style={{ alignSelf: 'center' }} trackColor={{ true: p.best, false: p.rule }} />
    </View>
  );
}

function Row({ icon, label, onPress, disabled, danger, last, link }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; danger?: boolean; last?: boolean; link?: boolean }) {
  const p = useInk();
  const color = danger ? p.high : p.ink;
  return (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole={link ? 'link' : 'button'} accessibilityState={{ disabled: Boolean(disabled) }}
      style={({ pressed }) => ({ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: disabled ? 0.45 : 1, backgroundColor: pressed ? p.press : 'transparent', borderBottomWidth: last ? 0 : 1, borderColor: p.rule })}>
      <Glyph name={icon} size={20} color={color} />
      <Text style={{ flex: 1, color, fontSize: 17 }}>{label}</Text>
      {link ? <Glyph name="chevronRight" size={15} color={p.muted} /> : null}
    </Pressable>
  );
}
