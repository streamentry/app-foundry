import { useState } from 'react';
import { Alert, View } from 'react-native';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import { takeBackup } from '../keep/act.ts';
import { commit, useBoard } from '../keep/store.ts';
import { writeBackup, type Backup } from '../logic/backup.ts';
import { coresCsv } from '../logic/csv.ts';
import { dayOf, fullDay, sayDay } from '../logic/day.ts';
import type { Shop } from '../logic/shop.ts';
import { BACKUP_WORDS, sayCores } from '../logic/words.ts';
import { pickBackup, sendFile } from '../phone/papers.ts';
import { Part } from '../ui/Page.tsx';
import { PushButton } from '../ui/Press.tsx';
import { usePaint, useToday } from '../ui/style.ts';
import { sendUnreadable } from './Broken.tsx';

const holds = ({ suppliers, cores }: Shop): string =>
  `${sayCores(cores.length)}, ${suppliers.length} ${suppliers.length === 1 ? 'supplier' : 'suppliers'}`;

export function DataSettings() {
  const { shop, prefs, copiedOn, attic } = useBoard();
  const paint = usePaint();
  const track = useTrack();
  const today = useToday();
  const [busy, setBusy] = useState(false);
  const run = (work: () => Promise<void>): void => {
    setBusy(true);
    work()
      .catch(() => Alert.alert('Not done', 'The file could not be read. Nothing has changed.'))
      .finally(() => setBusy(false));
  };

  const send = async (type: 'csv' | 'json'): Promise<void> => {
    const csv = type === 'csv';
    const text = csv ? coresCsv(shop, prefs.coin) : writeBackup(shop, prefs, Date.now());
    if (!(await sendFile(csv ? 'cores' : 'backup', type, text))) {
      Alert.alert('No file made', 'The phone could not write or share it.');
      return;
    }
    if (!csv) commit({ copiedOn: dayOf(new Date()) });
    track('feature_used', { feature: csv ? 'csv_shared' : 'backup_shared' });
  };
  const replace = (file: Backup): void => {
    if (!takeBackup(file)) return;
    track('feature_used', { feature: 'backup_restored' });
    Alert.alert('Restored', `On the board now: ${holds(file.shop)}.`);
  };
  const restore = async (): Promise<void> => {
    const file = await pickBackup();
    if (file === null) return;
    if (!file.ok) {
      Alert.alert('Not restored', `${BACKUP_WORDS[file.why]} Nothing has changed.`);
      return;
    }
    Alert.alert(
      'Replace everything?',
      `On this phone: ${holds(shop)}.\nIn the backup of ${fullDay(dayOf(new Date(file.savedAt)))}: ${holds(file.shop)}.\n\nThe backup takes the place of your cores, suppliers and settings. There is no way back.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace', style: 'destructive', onPress: () => replace(file) },
      ],
    );
  };
  return (
    <Part
      head="Your data"
      hint={
        copiedOn === null
          ? 'Kept on this phone only. No backup made yet.'
          : `Kept on this phone. Backup file last made or restored: ${sayDay(copiedOn, today)}.`
      }
    >
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <PushButton
          label="Back up"
          icon="backup"
          spoken="Make a backup file"
          disabled={busy}
          onPress={() => run(() => send('json'))}
        />
        <PushButton
          label="Restore"
          icon="restore"
          spoken="Restore a backup file"
          disabled={busy}
          onPress={() => run(restore)}
        />
        <PushButton
          label="Export CSV"
          icon="exportTable"
          spoken="Export all cores as a CSV table"
          disabled={busy || shop.cores.length === 0}
          onPress={() => run(() => send('csv'))}
        />
        {attic ? (
          <PushButton
            label="Unreadable records"
            icon="warning"
            spoken="Send the records that could not be read as a file"
            disabled={busy}
            onPress={() => run(sendUnreadable)}
          />
        ) : null}
      </View>
      <TelemetryConsentToggle
        p={{
          ink: paint.ink,
          muted: paint.dim,
          accent: paint.good,
          border: paint.dim,
          surface: paint.tag,
        }}
        locale="en"
      />
    </Part>
  );
}
