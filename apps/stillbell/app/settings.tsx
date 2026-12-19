import { Alert, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Icon, type IconName } from '@foundry/icons';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { requestAlertPermission } from '../src/alerts';
import { INTERVAL_CHOICES, PREP_CHOICES } from '../src/domain';
import { LINKS } from '../src/links';
import { clearLog, updateSettings, useStore } from '../src/store';
import { ui, useTone, type Tone } from '../src/theme';
import { COLUMN, Section } from '../src/ui';

function Row({ t, icon, label, onPress, tone }: { t: Tone; icon: IconName; label: string; onPress: () => void; tone?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? t.okTint : 'transparent' })}>
      <Icon name={icon} size={20} color={tone ?? t.accent} />
      <Text style={{ flex: 1, color: tone ?? t.ink, fontSize: 17 }}>{label}</Text>
      <Icon name="chevronRight" size={16} color={t.muted} />
    </Pressable>
  );
}

function SwitchRow({ t, icon, label, hint, value, onChange }: { t: Tone; icon: IconName; label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Icon name={icon} size={20} color={t.accent} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: t.ink, fontSize: 17 }}>{label}</Text>
        {hint ? <Text style={{ color: t.muted, fontSize: 13 }}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} trackColor={{ true: t.accent, false: t.ringTrack }} />
    </View>
  );
}

function Choices<T extends number>({ t, label, values, current, format, onPick }: { t: Tone; label: string; values: readonly T[]; current: number; format: (v: T) => string; onPick: (v: T) => void }) {
  return (
    <View style={{ padding: 16, gap: 10 }}>
      <Text style={{ color: t.ink, fontSize: 17 }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {values.map((v) => {
          const on = current === v;
          return (
            <Pressable key={v} onPress={() => onPick(v)} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${label}: ${format(v)}`}
              style={{ minHeight: 44, minWidth: 64, paddingHorizontal: 14, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? t.accent : t.bg, borderWidth: 1, borderColor: on ? t.accent : t.line }}>
              <Text style={{ color: on ? t.onAccent : t.ink, fontSize: 15, fontWeight: '700', fontFamily: ui }}>{format(v)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const t = useTone();
  const { settings, log } = useStore();
  const version = Constants.expoConfig?.version ?? '';
  const box = { backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' as const };
  const divider = <View style={{ height: 1, backgroundColor: t.line }} />;

  const setLockAlert = async (on: boolean) => {
    if (!on) { updateSettings({ lockAlert: false }); return; }
    if (await requestAlertPermission()) updateSettings({ lockAlert: true });
    else Alert.alert('Notifications are off', 'Allow notifications for Stillbell in your phone settings to get a chime when the screen is locked.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Settings', onPress: () => { void Linking.openSettings(); } },
    ]);
  };
  const confirmClear = () => {
    Alert.alert('Delete your history?', `${log.length} ${log.length === 1 ? 'sit' : 'sits'} and your streak are deleted. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: clearLog },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 16, gap: 24 }}>
      <Section t={t} title="Bells">
        <View style={box}>
          <SwitchRow t={t} icon="bell" label="Start bell" value={settings.startBell} onChange={(v) => updateSettings({ startBell: v })} />
          {divider}
          <SwitchRow t={t} icon="bell" label="End bell" value={settings.endBell} onChange={(v) => updateSettings({ endBell: v })} />
          {divider}
          <Choices t={t} label="Interval bell" values={INTERVAL_CHOICES} current={settings.intervalMinutes} format={(v) => (v === 0 ? 'Off' : `${v} min`)} onPick={(v) => updateSettings({ intervalMinutes: v })} />
        </View>
      </Section>
      <Section t={t} title="Session">
        <View style={box}>
          <Choices t={t} label="Settle in first" values={PREP_CHOICES} current={settings.prepSeconds} format={(v) => (v === 0 ? 'None' : `${v} s`)} onPick={(v) => updateSettings({ prepSeconds: v })} />
          {divider}
          <SwitchRow t={t} icon="timer" label="Chime when locked" hint="A notification at the end, if the screen locks" value={settings.lockAlert} onChange={(v) => { void setLockAlert(v); }} />
        </View>
      </Section>
      <Section t={t} title="About">
        <View style={box}>
          <View style={{ paddingHorizontal: 16 }}>
            <TelemetryConsentToggle p={{ ink: t.ink, muted: t.muted, accent: t.accent, border: t.line, surface: t.card }} />
          </View>
          {divider}
          <Row t={t} icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
          {divider}
          <Row t={t} icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
          {divider}
          <Row t={t} icon="delete" label="Delete history" tone={t.warn} onPress={confirmClear} />
        </View>
      </Section>
      <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>Stillbell {version} · No ads, no account. History stays on this device. Anonymous usage statistics are on until you turn them off above.</Text>
    </ScrollView>
  );
}
