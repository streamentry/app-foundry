import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import Constants from 'expo-constants';
import { Icon, type IconName } from '@foundry/icons';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import type { BackupRead } from '../src/core/backup.ts';
import { dayOf } from '../src/core/days.ts';
import { CURRENCY_CODES } from '../src/core/money.ts';
import { KINDS, RULES, type Kind } from '../src/core/nudge.ts';
import { FIRST_HOUR, LAST_HOUR } from '../src/core/settings.ts';
import { LINKS } from '../src/links.ts';
import { changeSettings, forgetUnread, restore } from '../src/shop/acts.ts';
import { agree, phoneAllows, wake } from '../src/shop/nudger.ts';
import { pickBackup, shareBackup, shareUnread } from '../src/shop/papers.ts';
import { useShop } from '../src/shop/store.ts';
import { ask, tell } from '../src/ui/ask.ts';
import { ChalkButton, Choices, Steps, SwitchLine } from '../src/ui/Controls.tsx';
import { useColors } from '../src/ui/looks.ts';
import { Heading, Print } from '../src/ui/Print.tsx';
import { Block, Notice, Sheet } from '../src/ui/Sheet.tsx';
import { writeDay } from '../src/ui/stage.ts';
import { ASK, DO, SETTINGS, TELL } from '../src/words.ts';

const KIND_ICON: Readonly<Record<Kind, IconName>> = {
  order: 'message',
  cut: 'scissors',
  measure: 'ruler',
};
const NONE: Readonly<Record<Kind, boolean>> = { order: false, cut: false, measure: false };
const FIRST_CHOICE = 17;

export default function Settings() {
  const { settings } = useShop();
  return (
    <Sheet>
      <YourBook />
      <Nudges />
      <Block>
        <Heading>{SETTINGS.ruler}</Heading>
        <Choices
          name={SETTINGS.ruler}
          value={settings.ruler}
          onChange={(ruler) => changeSettings({ ruler })}
          options={[
            { value: 'inch', label: SETTINGS.inch },
            { value: 'metric', label: SETTINGS.metric },
          ]}
        />
        <Heading>{SETTINGS.currency}</Heading>
        <Choices
          name={SETTINGS.currency}
          value={settings.currency}
          onChange={(currency) => changeSettings({ currency })}
          options={CURRENCY_CODES.map((code) => ({ value: code, label: code }))}
        />
      </Block>
      <YourData />
    </Sheet>
  );
}

function YourBook() {
  const colors = useColors();
  const track = useTrack();
  const { jobs, backedUpOn, unread } = useShop();
  const [busy, setBusy] = useState(false);
  const alone = (work: () => Promise<void>) => (): void => {
    if (busy) return;
    setBusy(true);
    void work()
      .catch(() => tell([TELL.notRestored, TELL.refusal['not-json']]))
      .finally(() => setBusy(false));
  };
  const back = alone(async () => {
    if (await shareBackup()) track('feature_used', { feature: 'backup' });
    else tell(TELL.notShared);
  });
  const take = (file: Extract<BackupRead, { ok: true }>): void => {
    if (!restore(file)) return;
    track('feature_used', { feature: 'restore' });
    tell(TELL.restored);
  };
  const bring = alone(async () => {
    const file = await pickBackup();
    if (!file) return;
    if (!file.ok) return tell([TELL.notRestored, TELL.refusal[file.why]]);
    const day = writeDay(dayOf(Date.parse(file.madeAt)));
    ask(ASK.restore(jobs.length, file.book.jobs.length, day), DO.restore, () => take(file));
  });
  return (
    <Block>
      <Heading>{SETTINGS.book}</Heading>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Icon
          name={backedUpOn ? 'done' : 'warning'}
          size={30}
          color={backedUpOn ? colors.good : colors.stop}
        />
        <View style={{ flex: 1 }}>
          <Print as="name">
            {backedUpOn ? SETTINGS.last(writeDay(backedUpOn)) : SETTINGS.never}
          </Print>
          <Print as="fine" tone="chalk">
            {SETTINGS.backupNote}
          </Print>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
        <ChalkButton label={DO.backUp} icon="backup" off={busy} onPress={back} />
        <ChalkButton label={DO.restore} icon="restore" off={busy} onPress={bring} />
      </View>
      {unread.length > 0 ? (
        <>
          <Notice icon="warning" tone="stop">
            {SETTINGS.unread(unread.length)}
          </Notice>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
            <ChalkButton
              label={DO.sendDamaged}
              icon="share"
              off={busy}
              onPress={alone(async () => {
                if (!(await shareUnread())) tell(TELL.notShared);
              })}
            />
            <ChalkButton
              label={DO.forget}
              icon="delete"
              tone="stop"
              onPress={() => ask(ASK.forget, DO.forget, () => void forgetUnread())}
            />
          </View>
        </>
      ) : null}
    </Block>
  );
}

/** Looked up again whenever somebody comes back from the settings of the phone. */
function useBlocked(asked: boolean): boolean {
  const [blocked, setBlocked] = useState(false);
  useEffect(() => {
    if (!asked) return;
    const look = (): void => {
      phoneAllows().then(
        (yes) => setBlocked(!yes),
        () => undefined,
      );
    };
    look();
    const { remove } = AppState.addEventListener('change', (s) => {
      if (s === 'active') look();
    });
    return remove;
  }, [asked]);
  return blocked;
}

function Nudges() {
  const { settings, settingsLost, memory } = useShop();
  // Until there is a yes every switch is off, because nothing is sent.
  const asked = memory.answer === 'yes';
  const [refused, setRefused] = useState(false);
  const blocked = useBlocked(asked) || refused;
  const { hour } = settings;
  const turn = async (kind: Kind, on: boolean): Promise<void> => {
    if (!asked) {
      const granted = await agree();
      setRefused(!granted);
      if (!granted) return;
    }
    // The first yes is a yes to this kind and to no other.
    changeSettings({ nudges: { ...(asked ? settings.nudges : NONE), [kind]: on } });
  };
  const move = (to: number) => (): void => void changeSettings({ hour: to });
  return (
    <Block>
      <Heading>{SETTINGS.nudges}</Heading>
      {settingsLost ? (
        <>
          <Notice icon="warning" tone="stop">
            {SETTINGS.lost}
          </Notice>
          <ChalkButton
            label={DO.keepSettings}
            icon="check"
            onPress={() => changeSettings({ nudges: settings.nudges })}
          />
        </>
      ) : null}
      {blocked ? (
        <>
          <Notice icon="warning" tone="stop">
            {SETTINGS.blocked}
          </Notice>
          <ChalkButton
            label={DO.openSettings}
            icon="settings"
            onPress={() => {
              Linking.openSettings().catch(() => undefined);
            }}
          />
        </>
      ) : null}
      {asked && memory.ignored >= RULES.enough ? (
        <>
          <Notice icon="bell" tone="ink">
            {SETTINGS.stopped}
          </Notice>
          <ChalkButton label={DO.wake} icon="play" onPress={wake} />
        </>
      ) : null}
      {KINDS.map((kind) => (
        <SwitchLine
          key={kind}
          words={SETTINGS.kinds[kind]}
          icon={KIND_ICON[kind]}
          on={asked && settings.nudges[kind]}
          onChange={(on) => void turn(kind, on)}
        />
      ))}
      <SwitchLine
        words={SETTINGS.usual}
        icon="clock"
        on={hour === null}
        onChange={(usual) => changeSettings({ hour: usual ? null : FIRST_CHOICE })}
      />
      {hour === null ? null : (
        <Steps
          name={SETTINGS.hour}
          value={`${hour}:00`}
          less={SETTINGS.earlier}
          more={SETTINGS.later}
          onLess={hour > FIRST_HOUR ? move(hour - 1) : null}
          onMore={hour < LAST_HOUR ? move(hour + 1) : null}
        />
      )}
      <Print as="fine" tone="chalk">
        {SETTINGS.nudgeNote}
      </Print>
    </Block>
  );
}

function YourData() {
  const colors = useColors();
  const visit = (url: string) => (): void => {
    Linking.openURL(url).catch(() => tell(TELL.noPage));
  };
  return (
    <Block last>
      <Heading>{SETTINGS.data}</Heading>
      <Print tone="chalk">{SETTINGS.stays}</Print>
      <TelemetryConsentToggle
        locale="en"
        p={{
          ink: colors.ink,
          muted: colors.chalk,
          accent: colors.link,
          border: colors.line,
          surface: colors.cloth,
        }}
      />
      <Heading>{SETTINGS.about}</Heading>
      <Print tone="chalk">{SETTINGS.honest}</Print>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18 }}>
        <ChalkButton label={SETTINGS.support} icon="info" onPress={visit(LINKS.support)} />
        <ChalkButton label={SETTINGS.privacy} icon="privacy" onPress={visit(LINKS.privacy)} />
        <ChalkButton label={SETTINGS.terms} icon="document" onPress={visit(LINKS.terms)} />
      </View>
      <Print as="fine" tone="chalk">
        {SETTINGS.version(Constants.expoConfig?.version ?? '')}
      </Print>
    </Block>
  );
}
