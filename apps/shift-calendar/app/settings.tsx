import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { SafeAreaView } from 'react-native-safe-area-context';
import { clearAllShifts, listShifts, remindersEnabled } from '../src/data/repository';
import { disableReminders, enableReminders, syncReminders } from '../src/services/reminders';
import { shareRosterCSV } from '../src/services/export';
import { readableError } from '../src/utils/presentation';
import { useSignalTheme } from '../src/ui/theme';
import { Action, PageHeader, Section, styles } from '../src/ui/components';

export default function SettingsScreen() {
  const { p } = useSignalTheme();
  const [enabled, setEnabled] = useState(false);
  const [total, setTotal] = useState(0);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function openPrivacyPolicy(): Promise<void> {
    try {
      await Linking.openURL('https://runlumi.app/apps/privacy/');
    } catch {
      Alert.alert('Unable to open privacy page', 'Try again later or visit https://runlumi.app/apps/privacy/.');
    }
  }

  useFocusEffect(useCallback(() => {
    let active = true;
    void (async () => {
      try {
        const [setting, records] = await Promise.all([remindersEnabled(), listShifts()]);
        if (active) { setEnabled(setting); setTotal(records.length); setReady(true); setError(null); }
      } catch (failure) {
        if (active) { setReady(false); setError(readableError(failure)); }
      }
    })();
    return () => { active = false; };
  }, []));

  async function toggle(): Promise<void> {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try {
      if (enabled) {
        await disableReminders();
        setEnabled(false);
      } else {
        const allowed = await enableReminders();
        if (allowed) {
          setEnabled(true);
        } else {
          Alert.alert('Reminders not enabled', 'Notification permission was not granted. You can enable it in system settings and try again.');
        }
      }
    } catch (failure) { setError(readableError(failure)); }
    finally { setBusy(false); }
  }

  async function exportCSV(): Promise<void> {
    if (busy || !ready) return;
    setBusy(true);
    setError(null);
    try { await shareRosterCSV(); }
    catch (failure) { setError(readableError(failure)); }
    finally { setBusy(false); }
  }

  function confirmDelete(): void {
    if (!ready || busy || total === 0) return;
    Alert.alert('Delete your whole roster?', 'This cannot be undone. Export your CSV first if you want a backup.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete everything',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            setBusy(true);
            try {
              await clearAllShifts();
              setTotal(0);
              if (enabled) await syncReminders([]);
              Alert.alert('Roster deleted', 'Your saved shifts have been removed from this device.');
            } catch (failure) { setError(readableError(failure)); }
            finally { setBusy(false); }
          })();
        },
      },
    ]);
  }

  return (
    <SafeAreaView edges={['bottom']} style={[styles.safe, { backgroundColor: p.canvas }]}>
      <ScrollView contentContainerStyle={styles.page}>
        <PageHeader eyebrow="YOUR DATA / YOUR CONTROL" title="Settings." subtitle="Your shifts stay on this device unless you export them." p={p} />
        {error ? <Text accessibilityRole="alert" style={{ padding: 13, color: p.ink, borderColor: p.accent, borderWidth: 1 }}>{error}</Text> : null}

        <View style={{ gap: 13 }}>
          <Section title="Shift reminders" p={p} right={<Icon name="bell" size={22} color={p.accent} weight="semibold" />} />
          <View style={{ padding: 17, borderWidth: 1, borderColor: p.border, borderRadius: 10, backgroundColor: p.surface, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name={enabled ? 'bell' : 'conceal'} size={22} color={enabled ? p.accent : p.muted} weight="semibold" />
              <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700' }}>{enabled ? 'On' : 'Off'}</Text>
            </View>
            <Text style={{ color: p.muted, lineHeight: 23, fontSize: 15 }}>
              A local notification one hour before each upcoming shift. Permission is asked only when you turn this on.
            </Text>
            <Action label={enabled ? 'Turn off' : 'Turn on'} icon="bell"
              accessibilityLabel={enabled ? 'Turn reminders off' : 'Turn reminders on'} p={p} secondary disabled={!ready || busy} onPress={() => { void toggle(); }} />
            <Text style={{ color: p.muted, lineHeight: 19, fontSize: 12 }}>
              Delivery is best effort and depends on device settings.
            </Text>
          </View>
        </View>

        <View style={{ gap: 13 }}>
          <Section title="Export and backup" p={p} right={<Icon name="backup" size={22} color={p.accent} weight="semibold" />} />
          <View style={{ padding: 17, borderWidth: 1, borderColor: p.border, borderRadius: 10, backgroundColor: p.surface, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Icon name="list" size={22} color={p.accent} weight="semibold" />
              <Text style={{ color: p.ink, fontSize: 17, fontWeight: '700' }}>{total} saved entries</Text>
            </View>
            <Text style={{ color: p.muted, lineHeight: 22, fontSize: 15 }}>
              A CSV you share where you choose. No cloud backup or import.
            </Text>
            <Action label="Export CSV" icon="exportTable" accessibilityLabel="Export my roster as CSV" p={p} secondary disabled={!ready || busy} onPress={() => { void exportCSV(); }} />
          </View>
        </View>

        <View style={{ gap: 13 }}>
          <Section title="Privacy" p={p} right={<Icon name="privacy" size={22} color={p.accent} weight="semibold" />} />
          <Text style={{ color: p.muted, fontSize: 15, lineHeight: 24 }}>
            Shifts are stored in a local SQLite database on this device. No account, location or ads. Anonymous usage statistics are on until you turn them off below.
            Uninstalling may remove your data, so export a CSV first.
          </Text>
          <TelemetryConsentToggle p={p} />
          <Pressable
            accessibilityRole="link"
            accessibilityLabel="Read the full privacy policy"
            accessibilityHint="Opens the Tini Apps privacy page in your browser."
            onPress={() => { void openPrivacyPolicy(); }}
            style={{ minHeight: 48, justifyContent: 'center' }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="link" size={18} color={p.accent} weight="semibold" />
              <Text style={{ color: p.accent, fontSize: 15, fontWeight: '700', textDecorationLine: 'underline' }}>Privacy policy</Text>
            </View>
          </Pressable>
          <Text style={{ color: p.muted, fontSize: 14, lineHeight: 22 }}>
            Hours are estimates, not payroll, tax or legal advice. Overnight shifts count on their start date.
          </Text>
        </View>

        <View style={{ borderTopWidth: 1, borderColor: p.border, paddingTop: 22, gap: 13 }}>
          <Section title="Remove data" p={p} right={<Icon name="delete" size={22} color={p.muted} weight="semibold" />} />
          <Text style={{ color: p.muted, fontSize: 14, lineHeight: 21 }}>Removes every shift and day off. Exported CSVs are kept.</Text>
          <Action label="Delete all shifts" icon="delete" p={p} destructive disabled={!ready || busy || total === 0} onPress={confirmDelete} />
        </View>

        <Text style={{ fontSize: 12, lineHeight: 19, color: p.muted, textAlign: 'center' }}>
          Tini Apps · Personal shift calendar
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
