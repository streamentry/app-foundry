import { useState, type ReactNode } from 'react';
import { Alert, Linking, ScrollView, Switch, View } from 'react-native';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from '@foundry/icons';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import { atHour } from '../src/domain/dates.ts';
import type { NudgeKind } from '../src/domain/nudges.ts';
import type { LengthUnit, WeightUnit } from '../src/domain/types.ts';
import { LINKS } from '../src/links.ts';
import { go } from '../src/nav.ts';
import {
  clearExports,
  pickBackup,
  shareBackup,
  shareDispatches,
  sharePicks,
} from '../src/services/files.ts';
import { clearDelivered, refreshNudge, requestNudgePermission } from '../src/services/nudges.ts';
import { eraseFarm, getSnapshot, setFarm, setSettings, useFarm } from '../src/store.ts';
import { ColumnHead, Line, Sheet, TagRow } from '../src/ui/kit.tsx';
import { notSaved } from '../src/ui/notSaved.ts';
import { sides, usePaint } from '../src/ui/theme.ts';
import { Glyph, Text } from '../src/ui/type.tsx';
import { clockWords, plural } from '../src/words.ts';

const HOURS = [6, 7, 8, 12, 18] as const;
const hourWords = (hour: number): string => clockWords(atHour('2026-01-01', hour));

export default function SettingsScreen() {
  const p = usePaint();
  const inset = useSafeAreaInsets();
  const track = useTrack();
  const { farm, settings, blocked, aside } = useFarm();
  const [busy, setBusy] = useState(false);
  const { nudges } = settings;
  const empty =
    farm.beds.length +
      farm.crops.length +
      farm.containers.length +
      farm.outlets.length +
      farm.picks.length ===
    0;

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
  const nudge = async (key: NudgeKind, on: boolean): Promise<void> => {
    if (on && !(await requestNudgePermission())) {
      Alert.alert('Notifications are off', 'Allow them for Furrowlot in system settings.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open settings', onPress: () => void Linking.openSettings() },
      ]);
      return;
    }
    const s = getSnapshot().settings;
    setSettings({ ...s, nudgeAsked: true, nudges: { ...s.nudges, [key]: on } });
    refreshNudge();
  };
  const units = (change: { weight?: WeightUnit; length?: LengthUnit }): void => {
    setSettings({ ...getSnapshot().settings, ...change });
    refreshNudge();
  };
  const exported = (work: () => Promise<void>): Promise<void> =>
    run(async () => {
      await work();
      track('feature_used', { feature: 'csv_exported' });
    });
  const restore = (): Promise<void> =>
    run(async () => {
      const file = await pickBackup();
      if (!file) return;
      const apply = (): void => {
        if (!setFarm(file)) {
          notSaved();
          return;
        }
        clearDelivered();
        refreshNudge();
        Alert.alert(
          'Restored',
          `${plural(file.picks.length, 'crate entry', 'crate entries')} on ${plural(file.beds.length, 'bed')}.`,
        );
      };
      if (empty) {
        apply();
        return;
      }
      Alert.alert(
        'Replace everything here?',
        `The backup has ${plural(file.picks.length, 'crate entry', 'crate entries')}. The ${plural(farm.picks.length, 'crate entry', 'crate entries')} on this device will be removed.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Replace', style: 'destructive', onPress: apply },
        ],
      );
    });
  const erase = (): void =>
    Alert.alert(
      'Delete everything?',
      `${aside ? 'This includes the data that could not be read. ' : ''}Beds, crops, crates and sent entries go. This cannot be undone. Save a backup first if you may want them again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete all',
          style: 'destructive',
          onPress: () => {
            if (!eraseFarm()) {
              notSaved();
              return;
            }
            clearDelivered();
            refreshNudge();
            void run(async () => clearExports());
          },
        },
      ],
    );
  const open = (url: string): void => void Linking.openURL(url).catch(() => undefined);

  return (
    <ScrollView
      style={{ backgroundColor: p.paper }}
      contentContainerStyle={{
        ...sides(inset),
        paddingTop: 12,
        paddingBottom: inset.bottom + 24,
        gap: 26,
      }}
    >
      <Section title="Units">
        <TagRow
          name="Weight unit"
          value={settings.weight}
          onChange={(weight) => units({ weight })}
          choices={[
            { value: 'kg', label: 'kg', spoken: 'Kilograms' },
            { value: 'lb', label: 'lb', spoken: 'Pounds' },
          ]}
        />
        <TagRow
          name="Bed length unit"
          value={settings.length}
          onChange={(length) => units({ length })}
          choices={[
            { value: 'm', label: 'm', spoken: 'Metres' },
            { value: 'ft', label: 'ft', spoken: 'Feet' },
          ]}
        />
      </Section>

      <Section title="Farm">
        <Sheet>
          <Line
            icon="list"
            title="Beds, crops, containers"
            note="And where lots go"
            onPress={() => go('/setup')}
            last
          />
        </Sheet>
      </Section>

      <Section title="Notes">
        <Sheet style={{ paddingVertical: 4 }}>
          <Toggle
            icon="tag"
            label="A lot left waiting"
            value={nudges.unsent}
            onChange={(v) => void nudge('unsent', v)}
          />
          <Toggle
            icon="area"
            label="A bed gone quiet"
            value={nudges.bed}
            onChange={(v) => void nudge('bed', v)}
          />
          <Toggle
            icon="chart"
            label="The week's weight"
            value={nudges.week}
            onChange={(v) => void nudge('week', v)}
            last
          />
        </Sheet>
        {nudges.unsent || nudges.bed || nudges.week ? (
          <TagRow
            name="Time of day for notes"
            value={nudges.hour}
            onChange={(hour) => {
              setSettings({
                ...getSnapshot().settings,
                nudges: { ...getSnapshot().settings.nudges, hour },
              });
              refreshNudge();
            }}
            choices={HOURS.map((h) => ({ value: h as number, label: hourWords(h) }))}
          />
        ) : null}
        <Text style={{ color: p.faded, fontSize: 14 }}>
          At most one a day, only about your own log.
        </Text>
      </Section>

      <Section title="Your data">
        <Sheet>
          <Line
            icon="exportTable"
            title="Export harvest CSV"
            onPress={
              busy || farm.picks.length === 0
                ? undefined
                : () => void exported(() => sharePicks(farm, settings.weight))
            }
          />
          <Line
            icon="exportTable"
            title="Export sent CSV"
            onPress={
              busy || farm.dispatches.length === 0
                ? undefined
                : () => void exported(() => shareDispatches(farm, settings.weight))
            }
          />
          <Line
            icon="archive"
            title="Save backup"
            onPress={busy || empty ? undefined : () => void run(() => shareBackup(farm))}
          />
          <Line
            icon="restore"
            title="Restore backup"
            onPress={busy || blocked ? undefined : () => void restore()}
          />
          <Line
            icon="delete"
            title="Delete everything"
            onPress={blocked || (empty && !aside) ? undefined : erase}
            last
          />
        </Sheet>
        <Text style={{ color: p.faded, fontSize: 14 }}>
          Your log stays on this device unless you share it.
        </Text>
        <Text style={{ color: p.faded, fontSize: 14 }}>
          Furrowlot is your own notebook, not a certified traceability or food-safety record.
        </Text>
      </Section>

      <Section title="About">
        <Sheet style={{ paddingVertical: 2 }}>
          <TelemetryConsentToggle
            p={{ ink: p.ink, muted: p.faded, accent: p.leaf, border: p.rule, surface: p.sheet }}
            locale="en"
          />
          <Line icon="privacy" title="Privacy" onPress={() => open(LINKS.privacy)} />
          <Line icon="info" title="Support" onPress={() => open(LINKS.support)} />
          <Line icon="document" title="Terms" onPress={() => open(LINKS.terms)} last />
        </Sheet>
        <Text
          style={{ color: p.faded, fontSize: 14 }}
        >{`Furrowlot ${Constants.expoConfig?.version ?? ''}`}</Text>
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 10 }}>
      <ColumnHead>{title}</ColumnHead>
      {children}
    </View>
  );
}

function Toggle({
  icon,
  label,
  value,
  onChange,
  last,
}: {
  icon: IconName;
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  last?: boolean;
}) {
  const p = usePaint();
  return (
    <View
      style={{
        minHeight: 52,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        borderBottomWidth: last ? 0 : 1,
        borderColor: p.rule,
      }}
    >
      <Glyph name={icon} size={19} color={p.soil} />
      <Text style={{ flex: 1, color: p.ink, fontSize: 17 }}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        accessibilityLabel={label}
        trackColor={{ true: p.leaf, false: p.rule }}
      />
    </View>
  );
}
