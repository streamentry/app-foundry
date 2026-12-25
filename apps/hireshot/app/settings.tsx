import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';
import { router, Stack, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle, useTelemetryConsent, useTrack } from '@foundry/telemetry';
import { Icon, type IconName } from '@foundry/icons';
import { BOX_FAULTS } from '../src/core/box.ts';
import { bytesOf } from '../src/core/pairs.ts';
import { DEPOSIT_DAYS, type NudgeKind, type Settings } from '../src/core/settings.ts';
import { sayBytes } from '../src/core/size.ts';
import { count } from '../src/core/words.ts';
import { announce } from '../src/device/arrival.ts';
import { nudgesAllowed } from '../src/device/bell.ts';
import { pickBox, sendBox } from '../src/device/carry.ts';
import { sendTable, sendUnread } from '../src/device/papers.ts';
import { LINKS, openLink } from '../src/links.ts';
import { ChipRow, LineButton, PickChip } from '../src/pieces/Buttons.tsx';
import { useStay } from '../src/pieces/leave.ts';
import { useTint } from '../src/pieces/look.ts';
import { useNudgesOn } from '../src/pieces/NudgeOffer.tsx';
import { Page, Part } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { changeSettings } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

export default function SettingsPage() {
  return (
    <Page>
      <Stack.Screen options={{ title: 'Settings' }} />
      <Pictures />
      <Nudges />
      <Privacy />
      <About />
    </Page>
  );
}

/** Pictures exist once, on this phone. So their safety comes first on this page. */
function Pictures() {
  const track = useTrack();
  const { hires, unread } = useShelf();
  const [busy, setBusy] = useState<'pack' | 'pick' | null>(null);
  const release = useStay(busy !== null);
  const size = hires.reduce((sum, h) => sum + bytesOf(h), 0);

  const pack = async (): Promise<void> => {
    setBusy('pack');
    const { sent, missing, unread: left } = await sendBox();
    setBusy(null);
    if (!sent)
      return Alert.alert('No backup made', 'Free some storage on this phone and try again.');
    track('feature_used', { feature: 'backup_shared' });
    const gaps = [
      ...(left > 0 ? [`${count(left, 'hire')} that cannot be read here, with all pictures`] : []),
      ...(missing > 0 ? [`${count(missing, 'picture')} that cannot be found on this phone`] : []),
    ];
    if (gaps.length > 0)
      Alert.alert(
        'Not everything is in it',
        `Left out: ${gaps.join(', and ')}. Do not delete the app.`,
      );
  };
  const pick = async (): Promise<void> => {
    setBusy('pick');
    const picked = await pickBox();
    setBusy(null);
    if (picked === null) return;
    if (!picked.ok) return Alert.alert('Not restored', BOX_FAULTS[picked.why]);
    announce(picked);
    release();
    router.push('/restore');
  };
  const table = async (): Promise<void> => {
    if (await sendTable()) track('feature_used', { feature: 'csv_shared' });
    else Alert.alert('No table made', 'Free some storage on this phone and try again.');
  };
  return (
    <Part
      title="Your pictures"
      note={`${count(hires.length, 'hire')}, ${sayBytes(size)}. They are only on this phone until you make a backup. The backup file is not encrypted.`}
    >
      <View>
        <LineButton
          label={busy === 'pack' ? 'Packing pictures' : 'Make backup'}
          icon="backup"
          spoken={
            unread.length > 0
              ? `Make a backup file. ${count(unread.length, 'hire')} that cannot be read will not be in it`
              : 'Make a backup file with all hires and pictures'
          }
          busy={busy !== null}
          onPress={() => void pack()}
        />
        <LineButton
          label={busy === 'pick' ? 'Reading backup' : 'Restore backup'}
          icon="restore"
          busy={busy !== null}
          onPress={() => void pick()}
        />
        <LineButton
          label="Export CSV"
          icon="exportTable"
          spoken="Export the list of hires as a CSV table, without pictures"
          busy={busy !== null}
          onPress={() => void table()}
        />
        {unread.length > 0 ? (
          <LineButton
            label="Send unreadable"
            icon="warning"
            tone="alert"
            onPress={() => void sendUnread()}
          />
        ) : null}
      </View>
    </Part>
  );
}

const HOURS: readonly { hour: number | null; label: string }[] = [
  { hour: null, label: 'Usual hour' },
  { hour: 8, label: '8 AM' },
  { hour: 12, label: 'Noon' },
  { hour: 17, label: '5 PM' },
  { hour: 19, label: '7 PM' },
];
type Choice = { readonly label: string; readonly on: boolean; readonly patch: Partial<Settings> };
type Row = {
  readonly kind: NudgeKind;
  readonly icon: IconName;
  readonly title: string;
  readonly when: readonly Choice[];
};
const rowsFor = (depositDays: number): readonly Row[] => [
  {
    kind: 'due',
    icon: 'clock',
    title: 'Before it goes back',
    when: [{ label: 'The day before', on: true, patch: {} }],
  },
  {
    kind: 'deposit',
    icon: 'money',
    title: 'While a deposit is open',
    when: DEPOSIT_DAYS.map((days) => ({
      label: `${days} days`,
      on: days === depositDays,
      patch: { depositDays: days },
    })),
  },
  {
    kind: 'clear',
    icon: 'photo',
    title: 'When old pictures take room',
    when: [{ label: 'After 90 days', on: true, patch: {} }],
  },
];

/** For each kind the answer to "when". Never is one of the answers, so there is no switch beside it. */
function Nudges() {
  const tint = useTint();
  const { settings, memory } = useShelf();
  const turnOn = useNudgesOn();
  const [allowed, setAllowed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      nudgesAllowed().then(setAllowed, () => setAllowed(false));
    }, []),
  );
  const live = allowed && memory.answer === 'yes';
  const choose = async (kind: NudgeKind, on: boolean, patch: Partial<Settings>): Promise<void> => {
    // While everything is off, a choice brings back its own kind and no other.
    const base = live ? settings.nudges : { due: false, deposit: false, clear: false };
    if (!changeSettings({ ...patch, nudges: { ...base, [kind]: on } })) return;
    if (on && !live) setAllowed(await turnOn());
  };
  return (
    <Part
      title="Nudges"
      note="At most one a day, none after three weeks without a visit. The lock screen can show the hire, the firm and the deposit."
    >
      {rowsFor(settings.depositDays).map(({ kind, icon, title, when }) => {
        const on = live && settings.nudges[kind];
        return (
          <View key={kind} style={{ gap: 8, paddingBottom: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name={icon} size={18} color={tint.ink} />
              <Say kind="strong" style={{ flexShrink: 1 }}>
                {title}
              </Say>
            </View>
            <ChipRow>
              <PickChip label="Never" picked={!on} onPress={() => void choose(kind, false, {})} />
              {when.map((choice) => (
                <PickChip
                  key={choice.label}
                  label={choice.label}
                  picked={on && choice.on}
                  onPress={() => void choose(kind, true, choice.patch)}
                />
              ))}
            </ChipRow>
          </View>
        );
      })}
      {live ? (
        <ChipRow label="Time of day">
          {HOURS.map(({ hour, label }) => (
            <PickChip
              key={label}
              label={label}
              picked={settings.hour === hour}
              onPress={() => changeSettings({ hour })}
            />
          ))}
        </ChipRow>
      ) : null}
    </Part>
  );
}

function Privacy() {
  const tint = useTint();
  const { available, granted } = useTelemetryConsent();
  return (
    <Part
      title="What leaves the phone"
      note={
        available && granted
          ? 'Your pictures, names and notes stay on this device unless you share them. Anonymous usage statistics are on to count monthly active installs until you turn them off here.'
          : 'Your pictures, names and notes stay on this device unless you share them.'
      }
    >
      <TelemetryConsentToggle
        locale="en"
        p={{
          ink: tint.ink,
          muted: tint.dim,
          accent: tint.out,
          border: tint.edge,
          surface: tint.sheet,
        }}
      />
    </Part>
  );
}

function About() {
  return (
    <Part
      title="Hireshot"
      note={`Version ${Constants.expoConfig?.version ?? ''}. Your own record, not independently verified.`}
    >
      <View>
        <LineButton label="Help" icon="info" onPress={() => openLink(LINKS.support)} />
        <LineButton label="Privacy" icon="privacy" onPress={() => openLink(LINKS.privacy)} />
        <LineButton
          label="Terms"
          icon="document"
          spoken="Terms of use"
          onPress={() => openLink(LINKS.terms)}
        />
      </View>
    </Part>
  );
}
