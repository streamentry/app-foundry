import { useState } from 'react';
import { Alert, Linking, ScrollView } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { MAX_PLANS, plansToAdd, roomFor } from '../src/core/backup.ts';
import type { System } from '../src/core/measure.ts';
import type { NudgeKind } from '../src/core/nudges.ts';
import { counted } from '../src/core/words.ts';
import { notSaved, succeeded } from '../src/feedback.ts';
import { LINKS } from '../src/links.ts';
import { clearCopies, pickBackup, shareAllText, shareBackup } from '../src/services/files.ts';
import { allowNudges, refreshNudges } from '../src/services/nudges.ts';
import {
  addPlans,
  deleteAll,
  getSnapshot,
  newId,
  reload,
  saveSettings,
  systemOf,
  useStore,
} from '../src/store.ts';
import {
  ActionButton,
  Heading,
  LinkRow,
  Note,
  Options,
  Panel,
  SwitchRow,
  Txt,
} from '../src/ui/kit.tsx';
import { usePalette, useSides } from '../src/ui/theme.ts';

/** Follows the hour the app is usually opened. */
const USUAL = 'usual';
const HOURS = [8, 10, 13, 17, 20] as const;
const hourText = (h: number): string =>
  new Date(2026, 0, 1, h).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
const open = (url: string): void => {
  Linking.openURL(url).catch(() => undefined);
};

export default function SettingsScreen() {
  const p = usePalette();
  const sides = useSides();
  const inset = useSafeAreaInsets();
  const { plans, unreadable, blocked, settings, settingsReadable } = useStore();
  const [busy, setBusy] = useState(false);
  const { nudges } = settings;

  const run = async (work: () => Promise<void>): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      await work();
    } catch (e) {
      Alert.alert('That did not work', e instanceof Error ? e.message : 'Try again.');
    } finally {
      setBusy(false);
    }
  };
  const setNudge = async (kind: NudgeKind, on: boolean): Promise<void> => {
    if (on && !(await allowNudges())) {
      Alert.alert('Notifications are off', 'Allow them for Patchyard in the phone’s settings.', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open settings',
          onPress: () => {
            Linking.openSettings().catch(() => undefined);
          },
        },
      ]);
      return;
    }
    saveSettings({ nudgeAsked: true, nudges: { ...getSnapshot().settings.nudges, [kind]: on } });
    refreshNudges();
  };
  const restore = async (): Promise<void> => {
    const found = await pickBackup();
    if (!found) return;
    const add = plansToAdd(getSnapshot().plans, found, newId);
    if (add.length === 0) {
      Alert.alert('Nothing to add', 'Every plan in this backup is already here.');
      return;
    }
    const room = roomFor(getSnapshot().plans.length);
    if (add.length > room) {
      Alert.alert(
        'Not enough room',
        `Patchyard holds ${MAX_PLANS} plans. This backup adds ${add.length} and there is room for ${room}. Nothing was restored.`,
      );
      return;
    }
    if (!addPlans(add)) {
      notSaved();
      return;
    }
    succeeded();
    refreshNudges();
    Alert.alert(
      'Restored',
      `${counted(add.length, 'plan')} added. Your other plans were not changed.`,
    );
  };
  const erase = (): void =>
    Alert.alert(
      'Delete every plan?',
      'This cannot be undone. Save a backup first if you may want them again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all',
          style: 'destructive',
          onPress: () => {
            if (!deleteAll()) notSaved();
            refreshNudges();
            void run(async () => clearCopies());
          },
        },
      ],
    );

  return (
    <ScrollView
      contentContainerStyle={{ ...sides, paddingTop: 4, paddingBottom: inset.bottom + 24, gap: 16 }}
    >
      {settingsReadable ? null : (
        <Panel>
          <Note icon="warning" tone="alert">
            Your settings could not be read. Nothing was changed.
          </Note>
          <ActionButton
            icon="restore"
            label="Try again"
            onPress={() => {
              reload();
              refreshNudges();
            }}
            style={{ backgroundColor: p.ground, alignSelf: 'flex-start' }}
          />
        </Panel>
      )}
      {settingsReadable ? (
        <>
          <Panel>
            <Heading>New plans use</Heading>
            <Options<System>
              name="Units for new plans"
              value={systemOf(settings)}
              options={[
                { value: 'in', label: 'Inches' },
                { value: 'cm', label: 'Centimeters' },
              ]}
              onChange={(system) => saveSettings({ system })}
            />
          </Panel>
          <Panel style={{ gap: 8 }}>
            <Heading>Reminders</Heading>
            <SwitchRow
              icon="cut"
              label="The next cut on a quilt I started"
              value={nudges.cut}
              onChange={(on) => {
                void setNudge('cut', on);
              }}
            />
            <SwitchRow
              icon="cart"
              label="What to buy, on a Saturday"
              value={nudges.shop}
              onChange={(on) => {
                void setNudge('shop', on);
              }}
            />
            {nudges.cut || nudges.shop ? (
              <Options<string | number>
                name="Time of day"
                value={nudges.hour ?? USUAL}
                options={[
                  {
                    value: USUAL,
                    label: 'Usual time',
                    spoken: 'The time you usually open the app',
                  },
                  ...HOURS.map((h) => ({ value: h, label: hourText(h) })),
                ]}
                onChange={(h) => {
                  saveSettings({ nudges: { ...nudges, hour: typeof h === 'number' ? h : null } });
                  refreshNudges();
                }}
              />
            ) : null}
            <Txt size={14} tone="soft">
              Days apart, and fewer if you ignore them.
            </Txt>
          </Panel>
        </>
      ) : null}
      <Panel style={{ gap: 4 }}>
        <Heading>Your data</Heading>
        <LinkRow
          icon="archive"
          label="Save backup"
          disabled={busy || plans.length === 0}
          onPress={() => {
            void run(() => shareBackup(plans));
          }}
        />
        <LinkRow
          icon="restore"
          label="Restore backup"
          disabled={busy || blocked}
          onPress={() => {
            void run(restore);
          }}
        />
        <LinkRow
          icon="document"
          label="Export as text"
          disabled={busy || plans.length === 0}
          onPress={() => {
            void run(() => shareAllText(plans));
          }}
        />
        <LinkRow
          icon="delete"
          label="Delete all plans"
          danger
          disabled={blocked || (plans.length === 0 && unreadable === 0)}
          onPress={erase}
        />
        <TelemetryConsentToggle
          p={{ ink: p.ink, muted: p.soft, accent: p.done, border: p.edge, surface: p.panel }}
          locale="en"
        />
        <Txt size={14} tone="soft">
          Plans stay on this phone unless you share them.
        </Txt>
      </Panel>
      <Panel style={{ gap: 4 }}>
        <Heading>About</Heading>
        <LinkRow away icon="privacy" label="Privacy" onPress={() => open(LINKS.privacy)} />
        <LinkRow away icon="info" label="Support" onPress={() => open(LINKS.support)} />
        <LinkRow away icon="document" label="Terms" onPress={() => open(LINKS.terms)} />
        <Txt size={14} tone="soft">{`Patchyard ${Constants.expoConfig?.version ?? ''}`}</Txt>
      </Panel>
    </ScrollView>
  );
}
