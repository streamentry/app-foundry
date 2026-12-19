import { Alert, Linking, Pressable, ScrollView, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { Icon, type IconName } from '@foundry/icons';
import { locale, t as S } from '../src/i18n';
import { LINKS } from '../src/links';
import { clearAll, setNewPerDay, totalCards, useStore } from '../src/store';
import { useTone, type Tone } from '../src/theme';
import { COLUMN, Section, Stepper } from '../src/ui';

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
  const { decks, settings } = useStore();
  const version = Constants.expoConfig?.version ?? '';
  const box = { backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, overflow: 'hidden' as const };
  const confirmClear = () => {
    Alert.alert(S.deleteAllTitle, S.deleteAllBody(decks.length, totalCards(decks)), [
      { text: S.cancel, style: 'cancel' },
      { text: S.deleteAllConfirm, style: 'destructive', onPress: clearAll },
    ]);
  };
  return (
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 16, gap: 24 }}>
      <Section t={t} title={S.studySection}>
        <View style={{ ...box, padding: 16, gap: 10, alignItems: 'flex-start' }}>
          <Text style={{ color: t.ink, fontSize: 17 }}>{S.newPerDay}</Text>
          <Stepper t={t} value={settings.newPerDay} min={0} max={50} text={String(settings.newPerDay)} spoken={S.newPerDay} onChange={setNewPerDay} />
        </View>
      </Section>
      <Section t={t} title={S.aboutSection}>
        <View style={box}>
          <View style={{ paddingHorizontal: 16 }}>
            <TelemetryConsentToggle p={{ ink: t.ink, muted: t.muted, accent: t.accent, border: t.line, surface: t.card }} locale={locale} />
          </View>
          <View style={{ height: 1, backgroundColor: t.line }} />
          <Row t={t} icon="privacy" label={S.privacy} onPress={() => void Linking.openURL(LINKS.privacy)} />
          <View style={{ height: 1, backgroundColor: t.line }} />
          <Row t={t} icon="info" label={S.support} onPress={() => void Linking.openURL(LINKS.support)} />
          <View style={{ height: 1, backgroundColor: t.line }} />
          <Row t={t} icon="delete" label={S.deleteAll} tone={t.again} onPress={confirmClear} />
        </View>
      </Section>
      <Text style={{ color: t.muted, fontSize: 13, textAlign: 'center' }}>{S.footer(version)}</Text>
    </ScrollView>
  );
}
