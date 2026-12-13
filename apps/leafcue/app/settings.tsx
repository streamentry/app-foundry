import { Alert, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Icon, type IconName } from '@foundry/icons';
import { hourLabel } from '../src/format';
import { hapticSelection } from '../src/haptics';
import { LINKS } from '../src/links';
import { requestReminderPermission } from '../src/reminders';
import { clearPlants, updateSettings, useStore } from '../src/store';
import { useTone, type Tone } from '../src/theme';
import { Section, Stepper } from '../src/ui';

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

export default function SettingsScreen() {
  const t = useTone();
  const { plants, settings } = useStore();
  const version = Constants.expoConfig?.version ?? '';
  const box = { backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' as const };

  const toggleReminders = async (on: boolean) => {
    hapticSelection();
    if (!on) { updateSettings({ reminders: false }); return; }
    if (await requestReminderPermission()) { updateSettings({ reminders: true }); return; }
    updateSettings({ reminders: false });
    Alert.alert('Notifications are off', 'Allow notifications for Leafcue in Settings to get watering reminders.', [
      { text: 'Not now', style: 'cancel' },
      { text: 'Open Settings', onPress: () => void Linking.openSettings() },
    ]);
  };
  const confirmClear = () => {
    Alert.alert('Delete all plants?', `${plants.length} ${plants.length === 1 ? 'plant' : 'plants'} and their watering history are deleted. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: clearPlants },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
      <Section t={t} title="Reminders">
        <View style={box}>
          <View style={{ minHeight: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Icon name="bell" size={20} color={t.accent} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.ink, fontSize: 17 }}>Watering reminders</Text>
              <Text style={{ color: t.muted, fontSize: 13 }}>One alert on each plant's day.</Text>
            </View>
            <Switch value={settings.reminders} onValueChange={(v) => void toggleReminders(v)} accessibilityLabel="Watering reminders" />
          </View>
          {settings.reminders ? (
            <View style={{ padding: 16, borderTopWidth: 1, borderColor: t.line, gap: 10, alignItems: 'flex-start' }}>
              <Text style={{ color: t.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1 }}>REMIND ME AT</Text>
              <Stepper t={t} value={settings.hour} min={5} max={22} text={hourLabel(settings.hour)} spoken="Reminder time" onChange={(h) => updateSettings({ hour: h })} />
            </View>
          ) : null}
        </View>
      </Section>

      <Section t={t} title="About">
        <View style={box}>
          <Row t={t} icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
          <View style={{ height: 1, backgroundColor: t.line }} />
          <Row t={t} icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
          <View style={{ height: 1, backgroundColor: t.line }} />
          <Row t={t} icon="delete" label="Delete all plants" tone={t.late} onPress={confirmClear} />
        </View>
      </Section>

      <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>
        Leafcue {version} · No ads, no account. Plants stay on this device.
      </Text>
    </ScrollView>
  );
}
