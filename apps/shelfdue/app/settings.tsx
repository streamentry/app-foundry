import { Alert, Linking, View } from 'react-native';
import { TelemetryConsentToggle, useTrack } from '@foundry/telemetry';
import {
  MAX_HOUR,
  MIN_HOUR,
  PCT_CHOICES,
  type AppSettings,
  type NudgeKind,
} from '../src/domain/settings.ts';
import { LINKS } from '../src/links.ts';
import { once } from '../src/nav.ts';
import { clearExports, pickBackup, shareBackup } from '../src/services/files.ts';
import { refreshNudges, requestNudgePermission } from '../src/services/nudges.ts';
import { eraseShop, getSnapshot, setSettings, setShop, useShop } from '../src/store.ts';
import { Choices, Field, GroupHead, Label, Line, Screen, SwitchLine } from '../src/ui/kit.tsx';
import { notSaved } from '../src/ui/notSaved.ts';
import { usePaint } from '../src/ui/theme.ts';
import { Text } from '../src/ui/type.tsx';

const HOURS: readonly number[] = Array.from(
  { length: MAX_HOUR - MIN_HOUR + 1 },
  (_, i) => MIN_HOUR + i,
);
const hourWords = (h: number): string => `${h} am`;

const change = (patch: Partial<AppSettings>): void =>
  setSettings({ ...getSnapshot().settings, ...patch });

export default function SettingsScreen() {
  const p = usePaint();
  const track = useTrack();
  const { shop, settings, blocked, aside } = useShop();
  const { nudges, currency } = settings;
  const empty =
    shop.sections.length === 0 && shop.products.length === 0 && shop.batches.length === 0;
  const anyNote = nudges.walk || nudges.month || nudges.quiet;

  const setNote = (kind: NudgeKind, on: boolean): void => {
    const apply = (): void => {
      change({ nudges: { ...getSnapshot().settings.nudges, [kind]: on }, nudgeAsked: true });
      refreshNudges();
    };
    if (!on) return apply();
    requestNudgePermission().then(
      (granted) => {
        if (granted) return apply();
        Alert.alert(
          'Notifications are off for Shelfdue',
          'Allow them in the Settings app, then turn this on again.',
          [
            { text: 'Not now', style: 'cancel' },
            { text: 'Open Settings', onPress: () => void Linking.openSettings() },
          ],
        );
      },
      () => undefined,
    );
  };

  const save = (): void =>
    once(() => {
      shareBackup(shop, settings.currency).then(
        () => track('feature_used', { feature: 'backup_saved' }),
        (e: unknown) => Alert.alert('Not saved', e instanceof Error ? e.message : 'Try again.'),
      );
    });
  const restore = (): void =>
    once(() => {
      pickBackup().then(
        (picked) => {
          if (!picked) return;
          const loaded = picked.shop;
          const n = loaded.batches.length;
          Alert.alert(
            'Replace the log with this backup?',
            `It holds ${loaded.products.length} products and ${n === 1 ? '1 batch' : `${n} batches`}. What is on this phone now is replaced and cannot be brought back.`,
            [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Replace',
                style: 'destructive',
                onPress: () => {
                  if (getSnapshot().blocked) {
                    Alert.alert('Not restored', 'Choose Start empty on the first screen first.');
                    return;
                  }
                  if (!setShop(loaded)) return notSaved();
                  // Amounts are whole minor units: they only read right in the format they were typed in.
                  if (picked.currency) change({ currency: picked.currency });
                  refreshNudges();
                  Alert.alert('Restored', 'The backup is now the log on this phone.');
                },
              },
            ],
          );
        },
        (e: unknown) =>
          Alert.alert(
            'Not restored',
            e instanceof RangeError ? e.message : 'That file could not be read.',
          ),
      );
    });
  const erase = (): void =>
    Alert.alert(
      'Delete everything?',
      'Sections, products, batches and entries are removed from this phone. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: () => {
            if (!eraseShop()) return notSaved();
            try {
              clearExports();
            } catch {
              // The copies are in the cache, which the system also clears.
            }
            refreshNudges();
          },
        },
      ],
    );
  const open = (url: string): void => {
    Linking.openURL(url).catch(() => Alert.alert('Could not open the page', url));
  };

  return (
    <Screen gap={22}>
      <View style={{ gap: 8 }}>
        <GroupHead>Dates on your packs</GroupHead>
        <Choices
          name="Date order"
          choices={[
            { value: 'DMY' as const, label: '31 / 12', spoken: 'Day, then month' },
            { value: 'MDY' as const, label: '12 / 31', spoken: 'Month, then day' },
          ]}
          value={settings.order}
          onChange={(order) => change({ order })}
        />
      </View>

      <View style={{ gap: 8 }}>
        <GroupHead>Markdown offered</GroupHead>
        <Text style={{ color: p.ink, fontSize: 15 }}>First</Text>
        <Choices
          name="First markdown"
          choices={PCT_CHOICES.map((c) => ({ value: c, label: `${c}%`, spoken: `${c} per cent` }))}
          value={settings.firstPct}
          onChange={(firstPct) => change({ firstPct })}
        />
        <Text style={{ color: p.ink, fontSize: 15 }}>Final</Text>
        <Choices
          name="Final markdown"
          choices={PCT_CHOICES.map((c) => ({ value: c, label: `${c}%`, spoken: `${c} per cent` }))}
          value={settings.finalPct}
          onChange={(finalPct) => change({ finalPct })}
        />
      </View>

      <View style={{ gap: 8 }}>
        <Field
          label="Currency sign"
          placeholder="None"
          value={currency.symbol}
          onChangeText={(symbol) =>
            change({ currency: { ...currency, symbol: symbol.slice(0, 3) } })
          }
          maxLength={3}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <Choices
          name="Prices have"
          choices={[
            { value: 2 as const, label: '1.20', spoken: 'Prices with cents' },
            { value: 0 as const, label: '120', spoken: 'Whole prices only' },
          ]}
          value={currency.decimals}
          onChange={(decimals) => change({ currency: { ...currency, decimals } })}
        />
        {shop.batches.length > 0 ? (
          <Text style={{ color: p.faded, fontSize: 14 }}>
            Changing this does not convert prices already saved.
          </Text>
        ) : null}
      </View>

      <View style={{ gap: 8 }}>
        <GroupHead>Notes from your log</GroupHead>
        <Label style={{ paddingVertical: 2 }}>
          <SwitchLine
            icon="today"
            title="Mornings with dates due"
            note="Thins out, then stops, if not opened"
            value={nudges.walk}
            onChange={(on) => setNote('walk', on)}
          />
          <SwitchLine
            icon="trend"
            title="Last month's losses"
            note="Once, in the first days of a month"
            value={nudges.month}
            onChange={(on) => setNote('month', on)}
          />
          <SwitchLine
            icon="empty"
            title="Empty log"
            note="Once, when no batch is open"
            value={nudges.quiet}
            onChange={(on) => setNote('quiet', on)}
            last
          />
        </Label>
        {anyNote ? (
          <Choices
            name="Time of day"
            choices={HOURS.map((h) => ({ value: h, label: hourWords(h) }))}
            value={nudges.hour}
            onChange={(hour) => {
              change({ nudges: { ...getSnapshot().settings.nudges, hour } });
              refreshNudges();
            }}
          />
        ) : null}
        <Text style={{ color: p.faded, fontSize: 14 }}>
          Never more than one in a day. Each is worked out from your log on this phone.
        </Text>
      </View>

      <View style={{ gap: 8 }}>
        <GroupHead>Backup</GroupHead>
        <Label style={{ paddingVertical: 2 }}>
          <Line
            icon="backup"
            title="Save a backup"
            note="The whole log and its price format"
            onPress={save}
            disabled={blocked || empty}
          />
          <Line
            icon="restore"
            title="Restore a backup"
            note="Replaces what is on this phone"
            onPress={restore}
            disabled={blocked}
            last
          />
        </Label>
        <Text style={{ color: p.faded, fontSize: 14 }}>
          CSV sheets are under Losses, in Records.
        </Text>
      </View>

      <View style={{ gap: 8 }}>
        <GroupHead>Statistics</GroupHead>
        <Label style={{ paddingVertical: 2 }}>
          <TelemetryConsentToggle
            p={{ ink: p.ink, muted: p.faded, accent: p.blue, border: p.rule, surface: p.label }}
            locale="en"
          />
        </Label>
      </View>

      <View style={{ gap: 8 }}>
        <GroupHead>Start over</GroupHead>
        <Label style={{ paddingVertical: 2 }}>
          <Line
            icon="delete"
            color={p.pull}
            title="Delete everything"
            note="Sections, products, batches and entries"
            onPress={erase}
            disabled={empty && !aside && !blocked}
            last
          />
        </Label>
      </View>

      <View style={{ gap: 8 }}>
        <GroupHead>About</GroupHead>
        <Label style={{ paddingVertical: 2 }}>
          <Line icon="privacy" title="Privacy" onPress={() => open(LINKS.privacy)} />
          <Line icon="message" title="Help and contact" onPress={() => open(LINKS.support)} />
          <Line icon="document" title="Terms of use" onPress={() => open(LINKS.terms)} last />
        </Label>
        <Text style={{ color: p.faded, fontSize: 14 }}>
          Shelfdue is your shop's own notebook. It works from the dates you type and does not decide
          whether food is safe to sell. It is not a food-safety or stock-control system.
        </Text>
      </View>
    </Screen>
  );
}
