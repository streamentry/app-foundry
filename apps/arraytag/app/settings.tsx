import { useEffect, useState } from 'react';
import { Alert, AppState, Linking, View } from 'react-native';
import Constants from 'expo-constants';
import type { IconName } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { changePrefs, restore } from '../src/keep/change.ts';
import { useStore } from '../src/keep/roofs.ts';
import { WEB } from '../src/links.ts';
import { forBackup, type Bundle, type BundleFault } from '../src/model/bundle.ts';
import { dayOf, sayDay } from '../src/model/days.ts';
import type { NudgeKind } from '../src/model/nudgeLines.ts';
import { COMPANY_MOST } from '../src/model/prefs.ts';
import { count } from '../src/model/words.ts';
import { giveBackup, giveUnread, pickBundle } from '../src/phone/files.ts';
import { answerNudges, phoneAllows } from '../src/phone/nudges.ts';
import { sure } from '../src/ui/ask.ts';
import { Button, Field, Line, Option, Options, SwitchLine } from '../src/ui/controls.tsx';
import { useColors } from '../src/ui/look.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { T } from '../src/ui/T.tsx';
import { useKeepOnLeave } from '../src/ui/useLeave.ts';
import { useCount } from '../src/ui/useCount.ts';

const FAULTS: Readonly<Record<BundleFault, string>> = {
  'too-big': 'The file is too large to be a backup.',
  'not-json': 'The file is damaged, or it is no backup.',
  'not-ours': 'This is not an Arraytag backup.',
  newer: 'It was made by a newer Arraytag. Update the app first.',
  prefs: 'The settings in it are damaged.',
  shape: 'A job in it is damaged.',
  serial: 'It holds a serial that no label can have.',
  history: 'The swap history of a module does not fit together.',
  link: 'A string in it leads to a module that is not there.',
  repeat: 'Something in it is there twice.',
};
const KINDS: readonly { kind: NudgeKind; icon: IconName; title: string; detail: string }[] = [
  { kind: 'gaps', icon: 'todo', title: 'Half mapped', detail: 'A roof left with something open' },
  {
    kind: 'unsent',
    icon: 'share',
    title: 'Not handed over',
    detail: 'A finished map nobody has yet',
  },
  { kind: 'copy', icon: 'backup', title: 'One phone', detail: 'Many serials without a backup' },
];
const HOURS: readonly { hour: number | null; label: string }[] = [
  { hour: null, label: 'My usual' },
  { hour: 8, label: '8:00' },
  { hour: 12, label: '12:00' },
  { hour: 17, label: '17:00' },
];
const visit = (url: string): void => {
  Linking.openURL(url).catch(() => Alert.alert('The page did not open', url));
};

/** Whether nudges reach the user: their own answer and the phone's, looked up again when the app comes back. */
function useReach(answer: 'yes' | 'no' | null): boolean {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    let mounted = true;
    const look = (): void => void phoneAllows().then((v) => mounted && setAllowed(v));
    look();
    const front = AppState.addEventListener('change', (state) => state === 'active' && look());
    return () => {
      mounted = false;
      front.remove();
    };
  }, [answer]);
  return answer === 'yes' && allowed;
}

function Reminders() {
  const { prefs, memory } = useStore();
  const reach = useReach(memory.answer);
  const turnOn = async (): Promise<boolean> => {
    if (await answerNudges(true)) return true;
    Alert.alert(
      'The phone blocks reminders',
      'Allow notifications for Arraytag in the system settings.',
      [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open settings', onPress: () => void Linking.openSettings() },
      ],
    );
    return false;
  };
  const flip = async (kind: NudgeKind, on: boolean): Promise<void> => {
    if (!on) return void changePrefs({ [kind]: false });
    // The first switch that goes on is the yes, for this kind alone.
    if (!reach && !(await turnOn())) return;
    changePrefs(
      reach ? { [kind]: true } : { gaps: false, unsent: false, copy: false, [kind]: true },
    );
  };
  return (
    <Part title="Reminders">
      <View>
        {KINDS.map(({ kind, ...words }) => (
          <SwitchLine
            key={kind}
            {...words}
            on={reach && prefs[kind]}
            onChange={(on) => void flip(kind, on)}
          />
        ))}
      </View>
      <Options label="Time of day">
        {HOURS.map(({ hour, label }) => (
          <Option
            key={label}
            label={label}
            chosen={prefs.hour === hour}
            onPress={() => changePrefs({ hour })}
          />
        ))}
      </Options>
    </Part>
  );
}

export default function Settings() {
  const p = useColors();
  const tally = useCount();
  const { jobs, prefs, memory, unread } = useStore();
  const [company, setCompany] = useState(prefs.company);
  const own = forBackup(jobs).length;
  const keepCompany = (): void => {
    if (company.trim() !== prefs.company) changePrefs({ company: company.trim() });
  };
  useKeepOnLeave(keepCompany);

  const backUp = async (): Promise<void> => {
    const result = await giveBackup();
    if (result === 'given') return tally('backup');
    Alert.alert(
      'No backup was made',
      result === 'too-big'
        ? 'There is too much for one file.'
        : 'Free some storage, then try again.',
    );
  };
  const put = (file: Bundle): void => {
    if (restore(file.jobs, file.prefs, file.madeAt)) {
      setCompany(file.prefs.company);
      tally('restore');
    }
  };
  const bringBack = async (): Promise<void> => {
    const file = await pickBundle().catch(() => ({ ok: false, why: 'not-json' }) as const);
    if (file === null) return;
    if (!file.ok) return Alert.alert('Nothing was changed', FAULTS[file.why]);
    sure(
      `Replace ${count(own, 'job')} with ${count(file.jobs.length, 'job')}?`,
      `The backup is from ${sayDay(dayOf(new Date(file.madeAt)))}. Everything on this phone makes way for it.`,
      'Replace',
      () => put(file),
    );
  };

  return (
    <Page>
      <Part title="On the map">
        <Field
          label="Company, printed at the top"
          value={company}
          maxLength={COMPANY_MOST}
          onChangeText={setCompany}
          onBlur={keepCompany}
        />
      </Part>
      <Part title="Backup">
        <Line
          icon="backup"
          title={
            memory.copiedAt === null ? 'No backup yet' : sayDay(dayOf(new Date(memory.copiedAt)))
          }
          detail={
            own < jobs.length
              ? 'One file with every job except the unchanged sample. It is not encrypted.'
              : 'One file with every job. It is not encrypted.'
          }
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <Button look="main" icon="backup" label="Back up" onPress={() => void backUp()} />
          <Button icon="restore" label="Restore" onPress={() => void bringBack()} />
        </View>
        {unread === 0 ? null : (
          <Line
            icon="warning"
            tone="warn"
            title={`${count(unread, 'job')} could not be read`}
            detail="Tap to save a copy for support."
            onPress={() => void giveUnread()}
          />
        )}
      </Part>
      <Reminders />
      <Part title="Your data">
        <T as="small" tone="soft">
          Roofs and serials stay on this phone until you share them.
        </T>
        <TelemetryConsentToggle
          p={{ ink: p.ink, muted: p.soft, accent: p.chalk, border: p.line, surface: p.sheet }}
          locale="en"
        />
      </Part>
      <Part title="Help">
        <View>
          <Line icon="info" title="Support" onPress={() => visit(WEB.help)} />
          <Line icon="privacy" title="Privacy" onPress={() => visit(WEB.privacy)} />
          <Line icon="document" title="Terms" onPress={() => visit(WEB.terms)} />
        </View>
        <T as="small" tone="soft">
          {`Arraytag ${Constants.expoConfig?.version ?? ''}. A record of what was read from the labels. It does not test or certify anything.`}
        </T>
      </Part>
    </Page>
  );
}
