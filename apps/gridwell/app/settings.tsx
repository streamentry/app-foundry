import { Alert, Linking, Pressable, ScrollView, Switch, Text, View, useColorScheme, useWindowDimensions } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { Icon, type IconName } from '@foundry/icons';
import { DIFFICULTIES, bestTime, formatTime } from '../src/domain';
import { hapticSelection } from '../src/haptics';
import { LINKS } from '../src/links';
import { locale, spokenDuration, t } from '../src/i18n';
import { clearRecords, updateSettings, useStore } from '../src/store';
import { dark, digitText, light, type Ink } from '../src/theme';

function Section({ ink, title, children }: { ink: Ink; title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ color: ink.faint, fontSize: 13, fontWeight: '600', letterSpacing: 1 }}>{title.toLocaleUpperCase()}</Text>
      <View style={{ backgroundColor: ink.sheet, borderRadius: 16, borderWidth: 1, borderColor: ink.rule, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

function Row({ ink, icon, label, onPress, tone }: { ink: Ink; icon: IconName; label: string; onPress: () => void; tone?: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: pressed ? ink.peer : 'transparent' })}>
      <Icon name={icon} size={20} color={tone ?? ink.accent} />
      <Text style={{ flex: 1, color: tone ?? ink.graphite, fontSize: 17 }}>{label}</Text>
      <Icon name="chevronRight" size={16} color={ink.faint} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const ink = useColorScheme() === 'dark' ? dark : light;
  const { records, settings } = useStore();
  const version = Constants.expoConfig?.version ?? '';
  // Above 1.3× text, or in languages with long words, the count and best time sit under the level name.
  const stacked = useWindowDimensions().fontScale > 1.3;

  const confirmReset = () => {
    Alert.alert(t.resetTitle, t.resetBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.reset, style: 'destructive', onPress: clearRecords },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
      <Section ink={ink} title={t.statistics}>
        {DIFFICULTIES.map((d, i) => {
          const solved = records.filter((r) => r.difficulty === d).length;
          const best = bestTime(records, d);
          return (
            <View key={d} accessible accessibilityLabel={t.statsRow(t.level[d], solved, best !== null ? spokenDuration(best) : null)}
              style={{ minHeight: 52, paddingHorizontal: 16, paddingVertical: 8, flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center',
                columnGap: 12, rowGap: 2, borderTopWidth: i ? 1 : 0, borderColor: ink.rule }}>
              <Text style={{ flex: stacked ? 0 : 1, color: ink.graphite, fontSize: 17 }}>{t.level[d]}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12, flexShrink: 1 }}>
                <Text style={{ flexShrink: 1, color: ink.faint, fontSize: 15 }}>{t.solvedCount(solved)}</Text>
                <Text style={{ minWidth: 56, textAlign: stacked ? 'left' : 'right', color: best !== null ? ink.pencil : ink.faint, ...digitText, fontSize: 18 }}>
                  {best !== null ? formatTime(best) : '—'}
                </Text>
              </View>
            </View>
          );
        })}
      </Section>

      <Section ink={ink} title={t.play}>
        <View style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="warning" size={20} color={ink.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: ink.graphite, fontSize: 17 }}>{t.showMistakes}</Text>
            <Text style={{ color: ink.faint, fontSize: 13 }}>{settings.showMistakes ? t.showMistakesOn : t.showMistakesOff}</Text>
          </View>
          <Switch value={settings.showMistakes} accessibilityLabel={t.showMistakes}
            onValueChange={(v) => { hapticSelection(); updateSettings({ showMistakes: v }); }} />
        </View>
      </Section>

      <Section ink={ink} title={t.about}>
        <View style={{ paddingHorizontal: 16 }}>
          <TelemetryConsentToggle p={{ ink: ink.graphite, muted: ink.faint, accent: ink.accent, border: ink.rule, surface: ink.sheet }} locale={locale} />
        </View>
        <View style={{ height: 1, backgroundColor: ink.rule }} />
        <Row ink={ink} icon="privacy" label={t.privacy} onPress={() => void Linking.openURL(LINKS.privacy)} />
        <View style={{ height: 1, backgroundColor: ink.rule }} />
        <Row ink={ink} icon="info" label={t.support} onPress={() => void Linking.openURL(LINKS.support)} />
        <View style={{ height: 1, backgroundColor: ink.rule }} />
        <Row ink={ink} icon="delete" label={t.resetStats} tone={ink.wrong} onPress={confirmReset} />
      </Section>

      <Text style={{ color: ink.faint, fontSize: 13, textAlign: 'center' }}>
        Gridwell {version} · {t.footer}
      </Text>
    </ScrollView>
  );
}
