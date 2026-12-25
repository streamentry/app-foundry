import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import Constants from 'expo-constants';
import type { IconName } from '@foundry/icons';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import { writeBackup, type Backup } from '../src/domain/backup.ts';
import { LONGEST } from '../src/domain/check.ts';
import { csvOf } from '../src/domain/csv.ts';
import { dayOf } from '../src/domain/days.ts';
import { NUDGE_KINDS, type NudgeKind } from '../src/domain/nudges.ts';
import { HOURS, WEEKS } from '../src/domain/settings.ts';
import { LINKS } from '../src/links.ts';
import { handOver, pickBackup, sendDamaged } from '../src/services/files.ts';
import { accept, mayAsk, phoneAllows } from '../src/services/nudger.ts';
import { changeSettings, noteBackup, takeBackup } from '../src/state/act.ts';
import { useLedger } from '../src/state/ledger.ts';
import { ask, tell } from '../src/ui/ask.ts';
import { longDay } from '../src/ui/dates.ts';
import { Entry } from '../src/ui/Entry.tsx';
import { Heading, Remark } from '../src/ui/Leader.tsx';
import { useColors } from '../src/ui/look.ts';
import { Inset, Page, Pair } from '../src/ui/Page.tsx';
import { Dial, Either, SlabButton, SwitchLine } from '../src/ui/press.tsx';
import { Say } from '../src/ui/Say.tsx';
import { BOOK, DO, REFUSED, RESTORE, SETTINGS } from '../src/words.ts';

const KIND_ICON: Readonly<Record<NudgeKind, IconName>> = {
  open: 'scale',
  under: 'money',
  stale: 'history',
};
const FIRST_PICK = 18;

function NewTests() {
  const { settings } = useLedger();
  const { unit, money } = settings;
  return (
    <>
      <Heading>{SETTINGS.tests}</Heading>
      <Either
        label={SETTINGS.unit}
        options={[
          { value: 'kg', label: 'kg' },
          { value: 'lb', label: 'lb' },
        ]}
        value={unit}
        onChange={(next) => changeSettings({ unit: next })}
      />
      <Entry
        icon="coins"
        label={SETTINGS.symbol}
        value={money.symbol}
        maxLength={LONGEST.symbol}
        autoCorrect={false}
        onChangeText={(symbol) => changeSettings({ money: { ...money, symbol } })}
      />
      <SwitchLine
        icon="number"
        label={SETTINGS.decimals}
        note={SETTINGS.decimalsNote}
        on={money.decimals === 2}
        onChange={(on) => changeSettings({ money: { ...money, decimals: on ? 2 : 0 } })}
      />
      <Say as="small" color="soft">
        {SETTINGS.fresh}
      </Say>
    </>
  );
}

/** True while the owner wants nudges and the phone holds them back. Looked at again on every return to the app. */
function useHeldBack(wanted: boolean): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!wanted) return undefined;
    const look = (): void => {
      phoneAllows().then(
        (yes) => setHeld(!yes),
        () => undefined,
      );
    };
    look();
    const back = AppState.addEventListener('change', (now) => {
      if (now === 'active') look();
    });
    return () => back.remove();
  }, [wanted]);
  return wanted && held;
}

function Nudges() {
  const { settings, settingsLost, memory } = useLedger();
  const { nudges, nudgeHour, staleWeeks } = settings;
  const early = !mayAsk();
  const yes = memory.answer === 'yes';
  const [refused, setRefused] = useState(false);
  const held = useHeldBack(yes);
  // Off means off: before the owner has said yes, no switch pretends to be on.
  const turn = async (kind: NudgeKind, on: boolean): Promise<void> => {
    if (yes) return void changeSettings({ nudges: { ...nudges, [kind]: on } });
    if (!on) return;
    if (!changeSettings({ nudges: { open: false, under: false, stale: false, [kind]: true } }))
      return;
    setRefused(!(await accept()));
  };
  const hour = nudgeHour ?? FIRST_PICK;
  const step = (patch: Parameters<typeof changeSettings>[0]) => (): void => {
    changeSettings(patch);
  };
  return (
    <>
      <Heading>{SETTINGS.nudges}</Heading>
      {early ? <Remark icon="info">{SETTINGS.early}</Remark> : null}
      {settingsLost ? (
        <>
          <Remark icon="warning">{SETTINGS.lost}</Remark>
          <SlabButton make="plain" label={DO.keep} icon="check" onPress={step({})} />
        </>
      ) : null}
      {held || refused ? (
        <>
          <Remark icon="warning">{SETTINGS.blocked}</Remark>
          <SlabButton
            make="plain"
            label={DO.phone}
            icon="settings"
            onPress={() => void Linking.openSettings()}
          />
        </>
      ) : null}
      {NUDGE_KINDS.map((kind) => (
        <SwitchLine
          key={kind}
          icon={KIND_ICON[kind]}
          label={SETTINGS.kinds[kind][0]}
          note={SETTINGS.kinds[kind][1]}
          disabled={early}
          on={yes && nudges[kind]}
          onChange={(on) => void turn(kind, on)}
        />
      ))}
      <Say as="small" color="soft">
        {SETTINGS.weeks}
      </Say>
      <Dial
        label={SETTINGS.weeks}
        value={SETTINGS.weeksValue(staleWeeks)}
        less={staleWeeks > WEEKS.least ? step({ staleWeeks: staleWeeks - 1 }) : null}
        more={staleWeeks < WEEKS.most ? step({ staleWeeks: staleWeeks + 1 }) : null}
      />
      <SwitchLine
        icon="clock"
        label={SETTINGS.usual}
        on={nudgeHour === null}
        onChange={(on) => changeSettings({ nudgeHour: on ? null : FIRST_PICK })}
      />
      {nudgeHour === null ? null : (
        <Dial
          label={SETTINGS.hour}
          value={`${hour}:00`}
          less={hour > HOURS.first ? step({ nudgeHour: hour - 1 }) : null}
          more={hour < HOURS.last ? step({ nudgeHour: hour + 1 }) : null}
        />
      )}
      <Say as="small" color="soft">
        {SETTINGS.lock}
      </Say>
    </>
  );
}

function Copies() {
  const { tests, settings, copiedOn, damaged } = useLedger();
  const track = useTrack();
  const [busy, setBusy] = useState(false);
  /** One file at a time, however often the button is tapped. */
  const alone = (work: () => Promise<void>) => (): void => {
    if (busy) return;
    setBusy(true);
    void work()
      .catch(() => tell(RESTORE.refused, REFUSED['not-json']))
      .finally(() => setBusy(false));
  };
  const backup = alone(async () => {
    const text = writeBackup(tests, settings, new Date());
    if (!(await handOver('backup', 'json', text))) return tell(SETTINGS.noShare);
    noteBackup();
    track('feature_used', { feature: 'backup' });
  });
  const table = alone(async () => {
    if (!(await handOver('tests', 'csv', csvOf(tests)))) return tell(SETTINGS.noShare);
    track('feature_used', { feature: 'csv' });
  });
  const replace = (file: Backup) => (): void => {
    if (!takeBackup(file)) return;
    track('feature_used', { feature: 'restore' });
    tell(RESTORE.done, BOOK.tests(file.tests.length));
  };
  const restore = alone(async () => {
    const file = await pickBackup();
    if (file === null) return;
    if (!file.ok) return tell(RESTORE.refused, REFUSED[file.why]);
    const day = longDay(dayOf(new Date(file.savedAt)));
    const body = RESTORE.body(tests.length, file.tests.length, day);
    ask(RESTORE.title, body, RESTORE.yes, replace(file), true);
  });
  const broken = alone(async () => {
    if (!(await sendDamaged())) tell(SETTINGS.noShare);
  });
  return (
    <>
      <Heading>{SETTINGS.safe}</Heading>
      <Remark
        icon={copiedOn === null ? 'warning' : 'document'}
        title={copiedOn === null ? SETTINGS.never : SETTINGS.copied(longDay(copiedOn))}
      >
        {copiedOn === null ? SETTINGS.neverNote : SETTINGS.copiedNote}
      </Remark>
      <Pair>
        <SlabButton make="plain" label={DO.backup} icon="backup" disabled={busy} onPress={backup} />
        <SlabButton
          make="plain"
          label={DO.restore}
          icon="document"
          disabled={busy}
          onPress={restore}
        />
        <SlabButton
          make="plain"
          label={DO.csv}
          icon="exportTable"
          disabled={busy}
          onPress={table}
        />
      </Pair>
      <Say as="small" color="soft">
        {SETTINGS.plain}
      </Say>
      {damaged > 0 ? (
        <>
          <Remark icon="warning">{BOOK.damaged(damaged)}</Remark>
          <SlabButton
            make="plain"
            label={DO.damaged}
            icon="share"
            disabled={busy}
            onPress={broken}
          />
        </>
      ) : null}
    </>
  );
}

function YourData() {
  const c = useColors();
  const visit = (url: string) => (): void => {
    Linking.openURL(url).catch(() => tell(SETTINGS.noPage));
  };
  return (
    <>
      <Heading>{SETTINGS.data}</Heading>
      <Say color="soft">{SETTINGS.stays}</Say>
      <TelemetryConsentToggle
        locale="en"
        p={{ ink: c.ink, muted: c.soft, accent: c.ink, border: c.rule, surface: c.sheet }}
      />
      <Pair>
        <SlabButton
          make="plain"
          label={SETTINGS.privacy}
          icon="privacy"
          onPress={visit(LINKS.privacy)}
        />
        <SlabButton
          make="plain"
          label={SETTINGS.support}
          icon="info"
          onPress={visit(LINKS.support)}
        />
        <SlabButton
          make="plain"
          label={SETTINGS.terms}
          icon="receipt"
          onPress={visit(LINKS.terms)}
        />
      </Pair>
      <Say as="small" color="soft">
        {SETTINGS.version(Constants.expoConfig?.version ?? '')}
      </Say>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Page>
      <Inset gap={10}>
        <NewTests />
        <View style={{ height: 6 }} />
        <Copies />
        <View style={{ height: 6 }} />
        <Nudges />
        <View style={{ height: 6 }} />
        <YourData />
      </Inset>
    </Page>
  );
}
