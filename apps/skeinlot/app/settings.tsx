import { useEffect, useState, type ReactNode } from 'react';
import { AppState, Linking, View } from 'react-native';
import Constants from 'expo-constants';
import { Icon, type IconName } from '@foundry/icons';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import { writeBackup, type BackupRead } from '../src/domain/backup.ts';
import { stashCsv } from '../src/domain/csv.ts';
import { dayOf } from '../src/domain/days.ts';
import { NUDGE_KINDS, type NudgeKind } from '../src/domain/nudges.ts';
import { FIRST_HOUR, LAST_HOUR, type LengthUnit } from '../src/domain/settings.ts';
import { PAGES } from '../src/links.ts';
import { handOver, pickBackup } from '../src/services/copies.ts';
import { acceptNudges, phoneAllows } from '../src/services/nudger.ts';
import {
  changeSettings,
  clearSample,
  loadSample,
  noteCopied,
  takeBackup,
} from '../src/state/act.ts';
import { useKept } from '../src/state/keep.ts';
import { DO, RESTORE_FAULTS, SETTINGS, SPOKEN, UNIT } from '../src/strings.ts';
import { Band } from '../src/ui/Band.tsx';
import { confirm, tell } from '../src/ui/confirm.ts';
import { useInk } from '../src/ui/look.ts';
import { Aside, Page } from '../src/ui/Page.tsx';
import { Choice, IconButton, SoftButton, Toggle } from '../src/ui/press.tsx';
import { Words } from '../src/ui/Words.tsx';
import { sendDamaged } from '../src/views/Stuck.tsx';

const UNITS: readonly LengthUnit[] = ['metres', 'yards'];
const KIND_ICON: Readonly<Record<NudgeKind, IconName>> = {
  short: 'cart',
  held: 'pin',
  oddment: 'archive',
};
const START_HOUR = 19;

function Heading({ children }: { children: string }) {
  return (
    <Aside>
      <Words set="name" accessibilityRole="header">
        {children}
      </Words>
    </Aside>
  );
}
const Small = ({ children, short = false }: { children: ReactNode; short?: boolean }) => (
  <Words set="small" tone={short ? 'short' : 'soft'}>
    {children}
  </Words>
);
const visit = (url: string): void => {
  Linking.openURL(url).catch(() => tell(SETTINGS.noPage));
};
/** "24 December 2026" or "December 24, 2026", as the phone writes dates. */
const inWords = (day: string): string =>
  new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { dateStyle: 'long' });

/** Where the only copy is matters most, so the section opens with the day of the last backup. */
function KeepingSafe() {
  const ink = useInk();
  const { stash, settings, copiedOn, spoiled } = useKept();
  const track = useTrack();
  const [busy, setBusy] = useState(false);
  const alone = (work: () => Promise<void>) => (): void => {
    if (busy) return;
    setBusy(true);
    void work()
      .catch(() => tell([SETTINGS.notRestored, RESTORE_FAULTS['not-json']]))
      .finally(() => setBusy(false));
  };
  const makeBackup = alone(async () => {
    const text = writeBackup(stash, settings, new Date());
    if (!(await handOver('backup', 'json', text))) return tell(SETTINGS.noShare);
    noteCopied();
    track('feature_used', { feature: 'backup' });
  });
  const shareYarns = alone(async () => {
    if (!(await handOver('yarns', 'csv', stashCsv(stash)))) return tell(SETTINGS.noShare);
    track('feature_used', { feature: 'csv' });
  });
  const replaceWith = (file: Extract<BackupRead, { ok: true }>): void => {
    if (!takeBackup(file)) return;
    track('feature_used', { feature: 'restore' });
    tell(SETTINGS.restored);
  };
  const openBackup = alone(async () => {
    const file = await pickBackup();
    if (file === null) return;
    if (!file.ok) return tell([SETTINGS.notRestored, RESTORE_FAULTS[file.why]]);
    const size = (s: typeof stash) => ({ yarns: s.yarns.length, projects: s.projects.length });
    confirm(
      SETTINGS.restoreAsk(size(stash), {
        ...size(file.stash),
        day: inWords(dayOf(new Date(file.savedAt))),
      }),
      SETTINGS.restoreYes,
      () => replaceWith(file),
    );
  });
  const never = copiedOn === null;
  return (
    <>
      <Heading>{SETTINGS.safe}</Heading>
      <Band gap={14}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Icon name={never ? 'warning' : 'done'} size={26} color={never ? ink.short : ink.yes} />
          <View style={{ flex: 1, gap: 4 }}>
            <Words set="name">
              {never ? SETTINGS.neverCopied : SETTINGS.copied(inWords(copiedOn))}
            </Words>
            <Words tone="soft">{never ? SETTINGS.neverCopiedNote : SETTINGS.copiedNote}</Words>
          </View>
        </View>
        <SoftButton label={DO.makeBackup} icon="backup" onPress={makeBackup} disabled={busy} />
        <Small>{SETTINGS.fileNote}</Small>
      </Band>
      <Band gap={14}>
        <Words>{SETTINGS.elsewhere}</Words>
        <SoftButton
          label={DO.openBackup}
          icon="document"
          tone="soft"
          onPress={openBackup}
          disabled={busy}
        />
        {spoiled ? (
          <>
            <Small short>{SETTINGS.spoiled}</Small>
            <SoftButton
              label={DO.sendDamaged}
              icon="share"
              tone="soft"
              onPress={() => void sendDamaged()}
            />
          </>
        ) : null}
      </Band>
      <Band gap={14}>
        <Words>{SETTINGS.spreadsheet}</Words>
        <SoftButton
          label={DO.shareYarns}
          icon="exportTable"
          tone="soft"
          onPress={shareYarns}
          disabled={busy}
        />
      </Band>
    </>
  );
}

/** Whether the phone lets nudges through. Looked up again when somebody comes back from the phone settings. */
function useBlocked(ask: boolean): readonly [boolean, (blocked: boolean) => void] {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (!ask) return undefined;
    const look = (): void => {
      phoneAllows().then(
        (allows) => setBlocked(!allows),
        () => undefined,
      );
    };
    look();
    const front = AppState.addEventListener('change', (state) => {
      if (state === 'active') look();
    });
    return () => front.remove();
  }, [ask]);
  return [blocked, setBlocked];
}

function Nudges() {
  const { settings, settingsLost, memory } = useKept();
  // The switches show what will happen: all are off until the owner has said yes.
  const asked = memory.answer === 'yes';
  const [blocked, setBlocked] = useBlocked(asked);
  const turn = async (kind: NudgeKind, on: boolean): Promise<void> => {
    if (on && !asked && !(await acceptNudges())) return setBlocked(true);
    // The first yes is a yes to this kind only.
    const rest = asked ? settings.nudges : { short: false, held: false, oddment: false };
    changeSettings({ nudges: { ...rest, [kind]: on } });
  };
  const hour = settings.nudgeHour;
  const move = (by: number) => (): void => {
    const next = (hour ?? START_HOUR) + by;
    changeSettings({ nudgeHour: Math.min(LAST_HOUR, Math.max(FIRST_HOUR, next)) });
  };
  return (
    <>
      <Heading>{SETTINGS.nudges}</Heading>
      <Band>
        {settingsLost ? (
          <>
            <Small short>{SETTINGS.waiting}</Small>
            <SoftButton label={DO.keepThese} icon="check" onPress={() => changeSettings({})} />
          </>
        ) : null}
        {blocked ? (
          <>
            <Small short>{SETTINGS.blocked}</Small>
            <SoftButton
              label={SETTINGS.openPhone}
              icon="settings"
              onPress={() => void Linking.openSettings()}
            />
          </>
        ) : null}
        {NUDGE_KINDS.map((kind) => (
          <Toggle
            key={kind}
            icon={KIND_ICON[kind]}
            label={SETTINGS.kinds[kind][0]}
            note={SETTINGS.kinds[kind][1]}
            on={asked && settings.nudges[kind]}
            onChange={(on) => void turn(kind, on)}
          />
        ))}
        <Toggle
          icon="clock"
          label={SETTINGS.usual}
          on={hour === null}
          onChange={(usual) => changeSettings({ nudgeHour: usual ? null : START_HOUR })}
        />
        {hour === null ? null : (
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <Words style={{ flex: 1 }}>{SETTINGS.hour}</Words>
            <IconButton
              ringed
              icon="decrement"
              label={SPOKEN.earlier}
              disabled={hour <= FIRST_HOUR}
              onPress={move(-1)}
            />
            <Words set="name" accessibilityLiveRegion="polite">
              {`${hour}:00`}
            </Words>
            <IconButton
              ringed
              icon="increment"
              label={SPOKEN.later}
              disabled={hour >= LAST_HOUR}
              onPress={move(1)}
            />
          </View>
        )}
        <Small>{SETTINGS.nudgesNote}</Small>
      </Band>
    </>
  );
}

function Sample() {
  const { stash, sample } = useKept();
  const bare = stash.yarns.length === 0 && stash.projects.length === 0;
  return (
    <>
      <Heading>{SETTINGS.sample}</Heading>
      <Band>
        <Small>{sample ? SETTINGS.sampleOn : SETTINGS.sampleNote}</Small>
        {sample ? (
          <SoftButton
            label={DO.clearSample}
            icon="delete"
            tone="short"
            onPress={() => confirm(SETTINGS.clearAsk, SETTINGS.clearYes, () => clearSample())}
          />
        ) : (
          <SoftButton
            label={DO.loadSample}
            icon="archive"
            disabled={!bare}
            onPress={() => confirm(SETTINGS.loadAsk, SETTINGS.loadYes, () => loadSample(), false)}
          />
        )}
      </Band>
    </>
  );
}

export default function Settings() {
  const ink = useInk();
  const { settings } = useKept();
  return (
    <Page>
      <KeepingSafe />
      <Nudges />
      <Heading>{SETTINGS.unit}</Heading>
      <Band>
        <View
          accessibilityRole="radiogroup"
          style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}
        >
          {UNITS.map((unit) => (
            <Choice
              key={unit}
              label={UNIT[unit]}
              chosen={unit === settings.unit}
              onPress={() => changeSettings({ unit })}
            />
          ))}
        </View>
      </Band>
      <Sample />
      <Band>
        <TelemetryConsentToggle
          locale="en"
          p={{
            ink: ink.ink,
            muted: ink.soft,
            accent: ink.madder,
            border: ink.rule,
            surface: ink.band,
          }}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <SoftButton
            tone="soft"
            label={SETTINGS.privacy}
            icon="privacy"
            onPress={() => visit(PAGES.privacy)}
          />
          <SoftButton
            tone="soft"
            label={SETTINGS.support}
            icon="info"
            onPress={() => visit(PAGES.support)}
          />
          <SoftButton
            tone="soft"
            label={SETTINGS.terms}
            icon="document"
            onPress={() => visit(PAGES.terms)}
          />
        </View>
        <Small>{SETTINGS.version(Constants.expoConfig?.version ?? '')}</Small>
      </Band>
    </Page>
  );
}
