import { useEffect, useState } from 'react';
import { Alert, AppState, Linking, View } from 'react-native';
import Constants from 'expo-constants';
import { Icon, type IconName } from '@foundry/icons';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import { writeBackup, type Backup } from '../src/domain/backup.ts';
import { clock } from '../src/domain/clock.ts';
import { dayOf } from '../src/domain/days.ts';
import { NUDGE_KINDS, type NudgeKind } from '../src/domain/nudgeLines.ts';
import { CLOCKS, FIRST_HOUR, LAST_HOUR } from '../src/domain/settings.ts';
import { LINKS } from '../src/links.ts';
import { dateText, pickBackup, shareJson } from '../src/services/files.ts';
import { phoneAllows, sayYes } from '../src/services/nudger.ts';
import {
  addSample,
  backupMade,
  changeSettings,
  dropAside,
  removeRecital,
  restore,
} from '../src/state/act.ts';
import { asideText, useStore } from '../src/state/store.ts';
import { CLOCK_WORDS, DO, NUDGE_WORDS, PAPERS, RESTORE_FLAWS, SETTINGS } from '../src/strings.ts';
import { ask, tell, useAlone } from '../src/ui/ask.ts';
import { Chips, PickChip, PlainButton, Steps, SwitchLine } from '../src/ui/controls.tsx';
import { useH24, useInk } from '../src/ui/look.ts';
import { Page, Part } from '../src/ui/Page.tsx';
import { Say } from '../src/ui/Say.tsx';

const NUDGE_ICON: Readonly<Record<NudgeKind, IconName>> = {
  lengths: 'clock',
  over: 'overdue',
  after: 'chart',
};
const EVENING = 18;

function Safe() {
  const ink = useInk();
  const track = useTrack();
  const { recitals, house, settings, copiedOn, aside } = useStore();
  const [busy, alone] = useAlone();
  const make = (): void =>
    alone(async () => {
      const text = writeBackup({ recitals, house }, settings, new Date());
      if (!(await shareJson('backup', text))) return tell(PAPERS.failed);
      track('feature_used', { feature: 'backup' });
      // The share sheet closes in the same way whether the file was kept or not, so only the teacher can say.
      Alert.alert(SETTINGS.arrivedTitle, SETTINGS.arrivedBody, [
        { text: DO.notYet, style: 'cancel' },
        { text: DO.saved, onPress: () => backupMade() },
      ]);
    });
  const take = (backup: Backup): void => {
    if (!restore(backup)) return;
    track('feature_used', { feature: 'restore' });
    tell(SETTINGS.restored);
  };
  const choose = (): void =>
    alone(async () => {
      const read = await pickBackup().catch(() => ({ ok: false, why: 'not-json' }) as const);
      if (read === null) return;
      if (!read.ok) return tell([SETTINGS.notRestored, RESTORE_FLAWS[read.why]]);
      const day = dateText(dayOf(new Date(read.savedAt)));
      const body = SETTINGS.restoreBody(recitals.length, read.book.recitals.length, day);
      ask(SETTINGS.restoreTitle, body, SETTINGS.replace, () => take(read));
    });
  const send = (): void =>
    alone(async () => {
      const text = asideText();
      if (text === null || !(await shareJson('damaged', text))) tell(PAPERS.failed);
    });
  return (
    <Part title={SETTINGS.safe}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Icon
          name={copiedOn ? 'done' : 'warning'}
          size={26}
          color={copiedOn ? ink.cue : ink.wait}
        />
        <View style={{ flex: 1 }}>
          <Say as="key">{copiedOn ? SETTINGS.copied(dateText(copiedOn)) : SETTINGS.never}</Say>
          <Say as="small" shade="pencil">
            {copiedOn ? SETTINGS.copiedNote : SETTINGS.neverNote}
          </Say>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <PlainButton label={DO.saveBackup} icon="backup" shade="cue" off={busy} onPress={make} />
        <PlainButton label={DO.restore} icon="restore" off={busy} onPress={choose} />
      </View>
      {aside === 0 ? null : (
        <View style={{ gap: 8 }}>
          <Say as="small" shade="wait">
            {SETTINGS.damaged(aside)}
          </Say>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <PlainButton label={DO.sendDamaged} icon="share" off={busy} onPress={send} />
            <PlainButton
              label={DO.clearDamaged}
              icon="delete"
              shade="late"
              onPress={() =>
                ask(SETTINGS.damagedTitle, SETTINGS.damagedBody, DO.delete, () => dropAside())
              }
            />
          </View>
        </View>
      )}
    </Part>
  );
}

/** Whether the phone lets nudges through, looked up again when somebody comes back from its settings. */
function useBlocked(wanted: boolean): boolean {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    let mounted = true;
    const look = (): void => {
      phoneAllows()
        .then((ok) => mounted && setBlocked(wanted && !ok))
        .catch(() => undefined);
    };
    look();
    const front = AppState.addEventListener('change', (s) => s === 'active' && look());
    return () => {
      mounted = false;
      front.remove();
    };
  }, [wanted]);
  return blocked;
}

function Nudges() {
  const h24 = useH24();
  const { settings, settingsLost, memory } = useStore();
  const [refused, setRefused] = useState(false);
  const yes = memory.answer === 'yes';
  const blocked = useBlocked(yes) || refused;
  const turn = async (kind: NudgeKind, on: boolean): Promise<void> => {
    if (on && !yes) {
      if (!(await sayYes())) return setRefused(true);
      setRefused(false);
      // The first yes is a yes to this kind and to no other.
      changeSettings({ nudges: { lengths: false, over: false, after: false, [kind]: true } });
      return;
    }
    changeSettings({ nudges: { ...settings.nudges, [kind]: on } });
  };
  const { hour } = settings;
  return (
    <Part title={SETTINGS.nudges} note={SETTINGS.nudgesNote}>
      {settingsLost ? (
        <View style={{ gap: 8, alignItems: 'flex-start' }}>
          <Say as="small" shade="wait">
            {SETTINGS.lost}
          </Say>
          <PlainButton label={DO.keepSettings} icon="check" onPress={() => changeSettings({})} />
        </View>
      ) : null}
      {blocked ? (
        <View style={{ gap: 8, alignItems: 'flex-start' }}>
          <Say as="small" shade="wait">
            {SETTINGS.blocked}
          </Say>
          <PlainButton
            label={DO.openPhone}
            icon="settings"
            onPress={() => void Linking.openSettings().catch(() => undefined)}
          />
        </View>
      ) : null}
      {NUDGE_KINDS.map((kind) => (
        <SwitchLine
          key={kind}
          icon={NUDGE_ICON[kind]}
          label={NUDGE_WORDS[kind][0]}
          note={NUDGE_WORDS[kind][1]}
          on={yes && settings.nudges[kind]}
          onChange={(on) => void turn(kind, on)}
        />
      ))}
      <SwitchLine
        icon="bell"
        label={SETTINGS.usual}
        on={hour === null}
        onChange={(usual) => changeSettings({ hour: usual ? null : EVENING })}
      />
      {hour === null ? null : (
        <Steps
          label={SETTINGS.hour}
          value={clock(hour * 60, h24)}
          low={hour <= FIRST_HOUR}
          high={hour >= LAST_HOUR}
          onStep={(by) => changeSettings({ hour: hour + by })}
        />
      )}
    </Part>
  );
}

export default function Settings() {
  const ink = useInk();
  const { settings, recitals } = useStore();
  const sample = recitals.find((r) => r.sample);
  const visit = (url: string) => (): void => {
    Linking.openURL(url).catch(() => tell(SETTINGS.noPage));
  };
  return (
    <Page>
      <Safe />
      <Nudges />
      <Part title={SETTINGS.clock}>
        <Chips radio>
          {CLOCKS.map((c) => (
            <PickChip
              key={c}
              label={CLOCK_WORDS[c]}
              on={settings.clock === c}
              onPress={() => changeSettings({ clock: c })}
            />
          ))}
        </Chips>
      </Part>
      <Part>
        <SwitchLine
          icon="music"
          label={SETTINGS.sample}
          note={SETTINGS.sampleNote}
          on={sample !== undefined}
          onChange={(on) => (on ? addSample() : sample && removeRecital(sample.id))}
        />
      </Part>
      <Part title={SETTINGS.small} note={SETTINGS.smallNote}>
        <TelemetryConsentToggle
          locale="en"
          p={{
            ink: ink.ink,
            muted: ink.pencil,
            accent: ink.cue,
            border: ink.line,
            surface: ink.sheet,
          }}
        />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <PlainButton label={DO.privacy} icon="privacy" onPress={visit(LINKS.privacy)} />
          <PlainButton label={DO.support} icon="info" onPress={visit(LINKS.support)} />
          <PlainButton label={DO.terms} icon="document" onPress={visit(LINKS.terms)} />
        </View>
        <Say as="small" shade="pencil">
          {SETTINGS.version(Constants.expoConfig?.version ?? '')}
        </Say>
      </Part>
    </Page>
  );
}
