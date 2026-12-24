import { useCallback, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { TelemetryConsentToggle, useTelemetryConsent, useTrack } from '@foundry/telemetry';
import { changeSettings, notSaved } from '../src/act.ts';
import { writeBackup, type BackupResult } from '../src/domain/backup.ts';
import { dayOf } from '../src/domain/days.ts';
import { BACKUP_MESSAGES } from '../src/domain/messages.ts';
import type { NudgeKind } from '../src/domain/nudges.ts';
import type { Book } from '../src/domain/types.ts';
import { crateTypes, customers, plainDay, stops } from '../src/domain/words.ts';
import { LINKS } from '../src/links.ts';
import { restoreFrom } from '../src/restore.ts';
import { pickBackup, shareBackup, shareCsv } from '../src/services/files.ts';
import { markYes, remindersAllowed, requestReminders } from '../src/services/reminders.ts';
import { useBook } from '../src/store.ts';
import { Block, FormLine, PlainButton, WriteLine } from '../src/ui/controls.tsx';
import { DayPartStrip } from '../src/ui/DayPartStrip.tsx';
import { LimitStepper } from '../src/ui/LimitStepper.tsx';
import { Perforation, ScrollSheet } from '../src/ui/Paper.tsx';
import { ReminderTile } from '../src/ui/ReminderTile.tsx';
import { Mark, Say } from '../src/ui/Say.tsx';
import { saveUnreadable } from '../src/ui/saveUnreadable.ts';
import { usePalette } from '../src/ui/theme.ts';

const BUSINESS_MAX = 80;

const contents = (book: Book): string =>
  `${customers(book.customers.length)}, ${crateTypes(book.types.length)} and ${stops(new Set(book.entries.map((e) => e.stopId)).size)}`;

const openPage = (url: string): void => {
  Linking.openURL(url).catch(() => Alert.alert('The page did not open', url));
};

export default function SettingsPage() {
  const { settings } = useBook();
  return (
    <ScrollSheet>
      <Block head="The round" note="Past this, a customer gets the clock mark on the round.">
        <LimitStepper
          days={settings.overdueDays}
          onChange={(overdueDays) => changeSettings({ overdueDays })}
        />
      </Block>
      <Perforation />
      <Reminders />
      <Perforation />
      <TheBook />
      <Perforation />
      <YourData />
      <Perforation />
      <SmallPrint />
    </ScrollSheet>
  );
}

function Reminders() {
  const { settings, memory } = useBook();
  const [allowed, setAllowed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      let here = true;
      remindersAllowed().then(
        (granted) => {
          if (here) setAllowed(granted);
        },
        () => undefined,
      );
      return () => {
        here = false;
      };
    }, []),
  );

  const live = allowed && memory.answer === 'yes';
  const on: Record<NudgeKind, boolean> = {
    overdue: live && settings.nudgeOverdue,
    tally: live && settings.nudgeTally,
  };
  const set = (kind: NudgeKind, wanted: boolean): void => {
    // The owner is changing what the tiles show, not a default that was never agreed to.
    const next = { ...on, [kind]: wanted };
    const apply = (): void => {
      // The kinds first: a yes must not cover one that is shown as off.
      if (changeSettings({ nudgeOverdue: next.overdue, nudgeTally: next.tally }) && wanted)
        markYes();
    };
    if (!wanted) return apply();
    requestReminders().then(
      (granted) => {
        setAllowed(granted);
        if (granted) return apply();
        Alert.alert(
          'Notifications are off',
          'Allow them for Crateback in the phone settings, then tick this again.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Phone settings', onPress: () => void Linking.openSettings() },
          ],
        );
      },
      () => undefined,
    );
  };
  return (
    <Block head="Reminders" note="One at most every three days. No customer is named.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <ReminderTile
          title="Waiting crates"
          when="Some are past your limit."
          on={on.overdue}
          onChange={(v) => set('overdue', v)}
        />
        <ReminderTile
          title="Quiet week"
          when="Crates are out and nothing was booked for a week."
          on={on.tally}
          onChange={(v) => set('tally', v)}
        />
      </View>
      {on.overdue || on.tally ? (
        <DayPartStrip
          hour={settings.nudgeHour}
          onChange={(nudgeHour) => changeSettings({ nudgeHour })}
        />
      ) : null}
    </Block>
  );
}

function TheBook() {
  const { book, settings } = useBook();
  const retired = book.customers.filter((c) => c.retired);
  return (
    <Block head="The book">
      <WriteLine
        label="Business name, on slips and statements"
        placeholder="Alder Lane Dairy"
        value={settings.business}
        maxLength={BUSINESS_MAX}
        autoCapitalize="words"
        onChangeText={(business) => changeSettings({ business })}
      />
      <View>
        <FormLine
          icon="box"
          title="Crate types"
          value={String(book.types.length)}
          opens
          onPress={() => router.push('/types')}
        />
        <FormLine
          icon="coins"
          title="Currency"
          value={settings.currency === '' ? 'None' : settings.currency}
          opens
          onPress={() => router.push('/currency')}
        />
        {retired.map((c) => (
          <FormLine
            key={c.id}
            icon="archive"
            title={c.name}
            detail="Retired customer"
            opens
            onPress={() => router.push({ pathname: '/customer', params: { id: c.id } })}
          />
        ))}
      </View>
    </Block>
  );
}

function YourData() {
  const p = usePalette();
  const track = useTrack();
  const { available } = useTelemetryConsent();
  const { book, settings, aside } = useBook();
  const [busy, setBusy] = useState(false);
  const empty = book.customers.length === 0 && book.types.length === 0;

  const run = (work: () => Promise<void>, failed: string): void => {
    if (busy) return;
    setBusy(true);
    work()
      .catch(() => Alert.alert(failed, 'Nothing on this phone has changed. Try again.'))
      .finally(() => setBusy(false));
  };
  // The share sheet does not say reliably whether a file was kept, so these events also count a cancelled one.
  const exportCsv = (): void =>
    run(async () => {
      await shareCsv(book);
      track('feature_used', { feature: 'csv_exported' });
    }, 'Not exported');
  const backup = (): void =>
    run(async () => {
      const file = writeBackup(book, settings, Date.now());
      if (!file.ok) {
        Alert.alert(
          'Not backed up',
          'The book is too large for a backup file that could be restored. Export the CSV to keep a copy, and write to us.',
        );
        return;
      }
      await shareBackup(file.text);
      track('feature_used', { feature: 'backup_saved' });
    }, 'Not backed up');
  const replaceWith = (file: Extract<BackupResult, { ok: true }>): void => {
    if (!restoreFrom(file)) return notSaved();
    track('feature_used', { feature: 'backup_restored' });
    Alert.alert('Restored', `The book now has ${contents(file.book)}.`);
  };
  const restore = (): void =>
    run(async () => {
      const file = await pickBackup();
      if (file === null) return;
      if (!file.ok) {
        Alert.alert(
          'Not restored',
          `${BACKUP_MESSAGES[file.reason]} Nothing on this phone has changed.`,
        );
        return;
      }
      const made = file.exportedAt > 0 ? ` of ${plainDay(dayOf(new Date(file.exportedAt)))}` : '';
      Alert.alert(
        'Replace the book?',
        `On this phone now: ${contents(book)}. They, your settings and any half-counted slip are replaced by the backup${made}: ${contents(file.book)}. This cannot be undone.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Replace', style: 'destructive', onPress: () => replaceWith(file) },
        ],
      );
    }, 'Not restored');

  return (
    <Block
      head="Your data"
      note="A backup holds the whole book, notes and settings. Keep one off this phone."
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mark name="document" size={28} tone="faint" />
        <Say style={{ flex: 1 }}>
          {empty ? 'Nothing in the book yet.' : `${contents(book)} on this phone.`}
        </Say>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <PlainButton
          label="Back up"
          icon="backup"
          spoken="Back up the whole book to one file"
          onPress={backup}
          disabled={busy || empty}
        />
        <PlainButton
          label="Restore"
          icon="restore"
          spoken="Restore a backup, replacing the book on this phone"
          onPress={restore}
          disabled={busy}
        />
        <PlainButton
          label="Export CSV"
          icon="exportTable"
          spoken="Export every stop as a CSV file, voided ones marked"
          onPress={exportCsv}
          disabled={busy || empty}
        />
        {aside ? (
          <PlainButton
            label="Save damaged copy"
            icon="warning"
            spoken="Save the records that could not be read as a file"
            onPress={saveUnreadable}
          />
        ) : null}
      </View>
      {available ? (
        <TelemetryConsentToggle
          p={{ ink: p.ink, muted: p.faint, accent: p.back, border: p.rule, surface: p.stub }}
          locale="en"
        />
      ) : null}
    </Block>
  );
}

function SmallPrint() {
  return (
    <Block head="Help and small print" note="Crateback counts crates. It moves no money.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <PlainButton label="Help" icon="message" onPress={() => openPage(LINKS.support)} />
        <PlainButton
          label="Privacy"
          icon="privacy"
          spoken="Crateback privacy page"
          onPress={() => openPage(LINKS.privacy)}
        />
        <PlainButton
          label="RunLumi privacy"
          icon="shield"
          onPress={() => openPage(LINKS.sharedPrivacy)}
        />
        <PlainButton label="Terms" icon="document" onPress={() => openPage(LINKS.terms)} />
      </View>
    </Block>
  );
}
