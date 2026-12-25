import { useEffect, useState } from 'react';
import { Alert, AppState, Linking, View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { Icon, type IconName } from '@foundry/icons';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import type { BackupFailure, Opened } from '../src/keep/backup.ts';
import { rawRows, useKept } from '../src/keep/store.ts';
import { PRIVACY, SUPPORT, TERMS } from '../src/links.ts';
import { changeSettings, restore } from '../src/phone/act.ts';
import { acceptNudges, declineNudges, phoneAllows } from '../src/phone/bell.ts';
import { pickBackup, sendBackup, sendFlags, sendRaw, sendRepairs } from '../src/phone/send.ts';
import { FIRST_HOUR, LAST_HOUR, NUDGE_KINDS, type NudgeKind } from '../src/settings.ts';
import { Dial } from '../src/ui/fields.tsx';
import { useLook } from '../src/ui/look.ts';
import { phoneSaysNo } from '../src/ui/NudgeOffer.tsx';
import { Chips, PickChip, Row, SideButton, SwitchRow } from '../src/ui/press.tsx';
import { Group, Sheet } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { dayOf, sayDay } from '../src/yard/day.ts';
import { many } from '../src/yard/say.ts';
import type { Yard } from '../src/yard/types.ts';

const NUDGES: Readonly<Record<NudgeKind, { icon: IconName; title: string; under: string }>> = {
  trouble: { icon: 'warning', title: 'Open problems', under: 'Marked and still not fixed' },
  season: { icon: 'calendar', title: 'Season dates', under: 'On the day you picked' },
  unwalked: { icon: 'walk', title: 'Stations not walked', under: 'A number without a place' },
  bare: { icon: 'photo', title: 'Views without flags', under: 'A picture and nothing in it' },
};
const NOT_OPENED: Readonly<Record<BackupFailure, string>> = {
  not_ours: 'This is not a Zoneflag backup.',
  damaged: 'The file is damaged or was changed. Send it over again as a file.',
  packed_again: 'Another program has unpacked and packed this file. Use the original one.',
  newer: 'It was made by a newer Zoneflag. Update the app first.',
  too_large: 'The file is larger than 80 MB, which no Zoneflag backup is.',
};
const contents = (y: Yard): string =>
  [
    many(y.views.length, 'view'),
    many(y.stations.length, 'station'),
    many(y.heads.length + y.parts.length, 'flag'),
    many(y.repairs.length, 'repair'),
  ].join(', ');
const clock = (hour: number): string =>
  new Date(2027, 0, 1, hour).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

export default function Settings() {
  const look = useLook();
  const track = useTrack();
  const { yard, settings, memory, settingsLost, laidAside } = useKept();
  const { nudges, hour, system } = settings;
  const [busy, setBusy] = useState(false);
  const [allowed, setAllowed] = useState(true);
  useEffect(() => {
    const ask = (): void => void phoneAllows().then(setAllowed);
    ask();
    // The owner may come back from the settings of the phone.
    const front = AppState.addEventListener('change', ask);
    return () => front.remove();
  }, [memory.answer]);
  const on = memory.answer === 'yes';

  const during = async (work: () => Promise<void>): Promise<void> => {
    setBusy(true);
    try {
      await work();
    } catch {
      Alert.alert('That did not work', 'Nothing was changed. Make some room and try again.');
    } finally {
      setBusy(false);
    }
  };
  const table = (send: () => Promise<boolean>) => () =>
    void during(async () => {
      if (await send()) track('feature_used', { feature: 'csv' });
      else Alert.alert('Not shared', 'The phone could not make or share the file.');
    });
  const backUp = (): void =>
    void during(async () => {
      const { sent, missing } = await sendBackup();
      if (!sent)
        return Alert.alert('No backup made', 'The phone could not make or share the file.');
      track('feature_used', { feature: 'backup' });
      if (missing > 0)
        Alert.alert(
          'Backup without all pictures',
          `${many(missing, 'picture')} could not be found on this phone and is not in it.`,
        );
    });
  const replace = (backup: Opened): void =>
    void during(async () => {
      if (!(await restore(backup)))
        return Alert.alert('Not restored', 'The phone could not store it. Your yard is unchanged.');
      track('feature_used', { feature: 'restore' });
      router.dismissTo('/');
    });
  const bringBack = (): void =>
    void during(async () => {
      const read = await pickBackup();
      if (read === null) return;
      if (!read.ok) return Alert.alert('Not restored', NOT_OPENED[read.why]);
      const empty = yard.views.length + yard.stations.length + yard.parts.length === 0;
      Alert.alert(
        'Replace the yard on this phone?',
        `The backup of ${sayDay(dayOf(read.madeAt))} has ${contents(read.yard)}.${
          empty ? '' : `\n\nIt replaces what is here: ${contents(yard)}. This cannot be undone.`
        }`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Replace', style: 'destructive', onPress: () => replace(read) },
        ],
      );
    });
  const lead = (name: IconName) => <Icon name={name} size={22} color={look.press} />;
  const busyOr = (work: () => void) => (busy ? undefined : work);
  const visit = (url: string) => () =>
    void Linking.openURL(url).catch(() => Alert.alert('No browser', url));

  return (
    <Sheet>
      {settingsLost ? (
        <Group>
          <Row
            lead={<Icon name="warning" size={22} color={look.alarm} />}
            title="Settings were reset"
            under="They could not be read. Nudges wait until you choose something here."
          />
        </Group>
      ) : null}
      <Group name="Tape measure" bare>
        <Chips name="Tape measure">
          <PickChip
            label="Feet, inches"
            chosen={system === 'feet'}
            onPress={() => changeSettings({ system: 'feet' })}
          />
          <PickChip
            label="Meters"
            chosen={system === 'meters'}
            onPress={() => changeSettings({ system: 'meters' })}
          />
        </Chips>
      </Group>
      <Group name="Nudges">
        <SwitchRow
          icon="bell"
          title="Nudge me"
          under={
            on && !allowed
              ? 'Held back by the phone settings'
              : 'One a day at most, days apart. Shows names from your yard.'
          }
          on={on}
          onChange={(yes) => {
            if (!yes) return declineNudges();
            void acceptNudges().then((granted) => {
              setAllowed(granted);
              if (!granted) phoneSaysNo();
            });
          }}
        />
        {on
          ? NUDGE_KINDS.map((kind) => (
              <SwitchRow
                key={kind}
                {...NUDGES[kind]}
                on={nudges[kind]}
                onChange={(yes) => changeSettings({ nudges: { ...nudges, [kind]: yes } })}
              />
            ))
          : null}
        {on ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: 14,
              paddingVertical: 6,
            }}
          >
            <Type cut="strong">Time of day</Type>
            <Dial
              name="Time of day"
              words={clock(hour)}
              onLess={hour > FIRST_HOUR ? () => changeSettings({ hour: hour - 1 }) : undefined}
              onMore={hour < LAST_HOUR ? () => changeSettings({ hour: hour + 1 }) : undefined}
            />
          </View>
        ) : null}
        {on && !allowed ? (
          <SideButton
            icon="settings"
            label="Phone settings"
            onPress={() => void Linking.openSettings()}
          />
        ) : null}
      </Group>
      <Group name="Keep it safe">
        <Row
          lead={lead('backup')}
          title="Make backup"
          under="One file with the pictures. Not encrypted."
          onPress={busyOr(backUp)}
        />
        <Row
          lead={lead('restore')}
          title="Restore backup"
          under="Shows what is in it before anything is replaced"
          onPress={busyOr(bringBack)}
        />
        <Row
          lead={lead('exportTable')}
          title="Flags as CSV"
          under="Heads, buried parts and their tapes"
          onPress={busyOr(table(sendFlags))}
        />
        <Row
          lead={lead('exportTable')}
          title="Repairs as CSV"
          under="Date, work, part and cost"
          onPress={busyOr(table(sendRepairs))}
        />
        {laidAside ? (
          <Row
            lead={lead('warning')}
            title="Damaged yard"
            under="Laid aside earlier. Send it out as a file."
            onPress={busyOr(() => {
              const raw = rawRows();
              if (raw !== null) table(() => sendRaw(raw))();
            })}
          />
        ) : null}
      </Group>
      <Group name="Your data">
        <Type cut="small" hue="soft" style={{ padding: 14 }}>
          Pictures and entries stay on this phone until you share them.
        </Type>
        <View style={{ paddingHorizontal: 14 }}>
          <TelemetryConsentToggle
            locale="en"
            p={{
              ink: look.ink,
              muted: look.soft,
              accent: look.press,
              border: look.rim,
              surface: look.panel,
            }}
          />
        </View>
        <Row lead={lead('privacy')} title="Privacy" onPress={visit(PRIVACY)} />
        <Row lead={lead('info')} title="Help" onPress={visit(SUPPORT)} />
        <Row lead={lead('document')} title="Terms" onPress={visit(TERMS)} />
      </Group>
      <Type cut="small" hue="soft" style={{ textAlign: 'center' }}>
        Zoneflag {Constants.expoConfig?.version ?? ''}
      </Type>
    </Sheet>
  );
}
