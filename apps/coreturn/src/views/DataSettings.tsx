import { useState } from 'react';
import { Alert, View } from 'react-native';
import { router } from 'expo-router';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import { holdCandidate } from '../keep/candidate.ts';
import { commit, useBoard } from '../keep/store.ts';
import { writeBackup } from '../logic/backup.ts';
import { coresCsv } from '../logic/csv.ts';
import { dayOf, sayDay } from '../logic/day.ts';
import { BACKUP_WORDS } from '../logic/words.ts';
import { pickBackup, sendBackup, sendTable } from '../phone/papers.ts';
import { Part } from '../ui/Page.tsx';
import { RowButton } from '../ui/Press.tsx';
import { usePaint, useToday } from '../ui/style.ts';
import { sendUnreadable } from './Broken.tsx';

/** The board exists once, on this phone. These rows are the ways out of it and back in. */
export function CopySettings() {
  const { shop, prefs, copiedOn, attic } = useBoard();
  const track = useTrack();
  const today = useToday();
  const [busy, setBusy] = useState(false);
  const oneByOne = (work: () => Promise<void>) => (): void => {
    if (busy) return;
    setBusy(true);
    work()
      .catch(() => Alert.alert('That did not work', 'The board is as it was.'))
      .finally(() => setBusy(false));
  };

  const backUp = oneByOne(async () => {
    if (!(await sendBackup(writeBackup(shop, prefs, Date.now())))) throw new Error('not shared');
    commit({ copiedOn: dayOf(new Date()) });
    track('feature_used', { feature: 'backup_shared' });
  });
  const readBack = oneByOne(async () => {
    const read = await pickBackup();
    if (read === null) return;
    if (!read.ok) {
      Alert.alert('This file cannot be used', BACKUP_WORDS[read.why]);
      return;
    }
    holdCandidate(read);
    router.navigate('/restore');
  });
  const table = oneByOne(async () => {
    if (!(await sendTable(coresCsv(shop, prefs.coin)))) throw new Error('not shared');
    track('feature_used', { feature: 'csv_shared' });
  });
  return (
    <Part
      head="The only copy is here"
      hint="Lose the phone and the board is gone, unless you have a file."
    >
      <View>
        <RowButton
          icon="backup"
          title="Make a backup"
          detail={
            copiedOn === null
              ? 'None made yet'
              : `File last made or restored: ${sayDay(copiedOn, today)}`
          }
          onPress={backUp}
        />
        <RowButton
          icon="restore"
          title="Open a backup"
          detail="You compare both boards before one replaces the other"
          onPress={readBack}
        />
        {shop.cores.length === 0 ? null : (
          <RowButton
            icon="exportTable"
            title="Table of all cores"
            detail="CSV file for a spreadsheet"
            onPress={table}
          />
        )}
        {attic ? (
          <RowButton
            icon="warning"
            title="Unreadable records"
            detail="Put away earlier. Send them out as a file"
            onPress={oneByOne(sendUnreadable)}
          />
        ) : null}
      </View>
    </Part>
  );
}

export function CountSettings() {
  const paint = usePaint();
  return (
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
  );
}
