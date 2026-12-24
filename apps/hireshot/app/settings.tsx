import { useCallback, useState } from 'react';
import { Alert, Pressable, Switch, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import Constants from 'expo-constants';
import { TelemetryConsentToggle, useTelemetryConsent, useTrack } from '@foundry/telemetry';
import { Icon, type IconName } from '@foundry/icons';
import { BOX_FAULTS } from '../src/core/box.ts';
import { bytesOf } from '../src/core/pairs.ts';
import { DEPOSIT_DAYS, type NudgeKind } from '../src/core/settings.ts';
import { sayBytes } from '../src/core/size.ts';
import { count } from '../src/core/words.ts';
import { announce } from '../src/device/arrival.ts';
import { answerNudges, nudgesAllowed } from '../src/device/bell.ts';
import { pickBox, sendBox } from '../src/device/carry.ts';
import { sendTable, sendUnread } from '../src/device/papers.ts';
import { LINKS, openLink } from '../src/links.ts';
import { ChipRow, LineButton, PickChip } from '../src/pieces/Buttons.tsx';
import { TOUCH, useTint } from '../src/pieces/look.ts';
import { sayRefused } from '../src/pieces/NudgeQuestion.tsx';
import { Page, Part } from '../src/pieces/Page.tsx';
import { Say } from '../src/pieces/Say.tsx';
import { changeSettings } from '../src/shelf/act.ts';
import { useShelf } from '../src/shelf/store.ts';

export default function SettingsPage() {
  return (
    <Page>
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
  const size = hires.reduce((sum, h) => sum + bytesOf(h), 0);

  const pack = async (): Promise<void> => {
    setBusy('pack');
    const { sent, missing } = await sendBox();
    setBusy(null);
    if (!sent)
      return Alert.alert('No backup made', 'Free some storage on this phone and try again.');
    track('feature_used', { feature: 'backup_shared' });
    if (missing > 0)
      Alert.alert(
        'Some pictures are missing',
        `${count(missing, 'picture')} could not be found on this phone and are not in the backup.`,
      );
  };
  const pick = async (): Promise<void> => {
    setBusy('pick');
    const picked = await pickBox();
    setBusy(null);
    if (picked === null) return;
    if (!picked.ok) return Alert.alert('Not restored', BOX_FAULTS[picked.why]);
    announce(picked);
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
          spoken="Make a backup file with all hires and pictures"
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

const KINDS: readonly { kind: NudgeKind; icon: IconName; title: string; note: string }[] = [
  { kind: 'due', icon: 'clock', title: 'Due back', note: 'The day before the return' },
  {
    kind: 'deposit',
    icon: 'money',
    title: 'Deposit open',
    note: 'At most three times for each hire',
  },
  { kind: 'clear', icon: 'photo', title: 'Old pictures', note: '90 days after a hire has closed' },
];
const HOURS: readonly { hour: number | null; label: string }[] = [
  { hour: null, label: 'Usual hour' },
  { hour: 8, label: '8 AM' },
  { hour: 12, label: 'Noon' },
  { hour: 17, label: '5 PM' },
  { hour: 19, label: '7 PM' },
];

function Nudges() {
  const track = useTrack();
  const { settings, memory } = useShelf();
  const [allowed, setAllowed] = useState(false);
  useFocusEffect(
    useCallback(() => {
      nudgesAllowed().then(setAllowed, () => setAllowed(false));
    }, []),
  );
  const live = allowed && memory.answer === 'yes';
  const turn = async (kind: NudgeKind, on: boolean): Promise<void> => {
    // The first switch that goes on brings only its own kind back, not the ones that were on by default.
    const nudges = live ? settings.nudges : { due: false, deposit: false, clear: false };
    if (!changeSettings({ nudges: { ...nudges, [kind]: on } })) return;
    if (!on || live) return;
    const granted = await answerNudges('yes');
    setAllowed(granted);
    track('feature_used', { feature: granted ? 'nudges_on' : 'nudges_off' });
    if (!granted) sayRefused();
  };
  return (
    <Part
      title="Nudges"
      note="At most one a day. They can show the hire, the firm and the deposit on the lock screen."
    >
      <View>
        {KINDS.map(({ kind, icon, title, note }) => (
          <Toggle
            key={kind}
            icon={icon}
            title={title}
            note={note}
            on={live && settings.nudges[kind]}
            onTurn={(on) => void turn(kind, on)}
          />
        ))}
      </View>
      {live ? (
        <>
          <Say kind="small" tone="dim">
            Time of day
          </Say>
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
          <Say kind="small" tone="dim">
            Days before asking about a deposit
          </Say>
          <ChipRow label="Days before asking about a deposit">
            {DEPOSIT_DAYS.map((days) => (
              <PickChip
                key={days}
                label={`${days}`}
                picked={settings.depositDays === days}
                onPress={() => changeSettings({ depositDays: days })}
              />
            ))}
          </ChipRow>
        </>
      ) : null}
    </Part>
  );
}

function Toggle({
  icon,
  title,
  note,
  on,
  onTurn,
}: {
  icon: IconName;
  title: string;
  note: string;
  on: boolean;
  onTurn: (on: boolean) => void;
}) {
  const tint = useTint();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={note}
      accessibilityState={{ checked: on }}
      onPress={() => onTurn(!on)}
      style={{ minHeight: TOUCH + 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}
    >
      <Icon name={icon} size={20} color={tint.ink} />
      <View style={{ flex: 1 }}>
        <Say kind="strong">{title}</Say>
        <Say kind="small" tone="dim">
          {note}
        </Say>
      </View>
      <Switch
        value={on}
        onValueChange={onTurn}
        trackColor={{ true: tint.out, false: tint.edge }}
        accessible={false}
        importantForAccessibility="no"
      />
    </Pressable>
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
