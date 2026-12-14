import { Alert, Linking, Pressable, ScrollView, Switch, Text, View, useColorScheme } from 'react-native';
import Constants from 'expo-constants';
import { Icon, type IconName } from '@foundry/icons';
import { DIFFICULTIES, DIFFICULTY_LABEL, bestTime, formatTime } from '../src/domain';
import { hapticSelection } from '../src/haptics';
import { LINKS } from '../src/links';
import { spokenTime } from '../src/spoken';
import { clearRecords, updateSettings, useStore } from '../src/store';
import { dark, digitText, light, type Ink } from '../src/theme';

function Section({ ink, title, children }: { ink: Ink; title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ color: ink.faint, fontSize: 13, fontWeight: '600', letterSpacing: 1 }}>{title.toUpperCase()}</Text>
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

  const confirmReset = () => {
    Alert.alert('Reset statistics?', 'Solve counts and best times are deleted. Your current puzzle stays.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: clearRecords },
    ]);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
      <Section ink={ink} title="Statistics">
        {DIFFICULTIES.map((d, i) => {
          const solved = records.filter((r) => r.difficulty === d).length;
          const best = bestTime(records, d);
          return (
            <View key={d} accessible accessibilityLabel={`${DIFFICULTY_LABEL[d]}: ${solved} solved${best !== null ? ', best time ' + spokenTime(best) : ''}`}
              style={{ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', borderTopWidth: i ? 1 : 0, borderColor: ink.rule }}>
              <Text style={{ flex: 1, color: ink.graphite, fontSize: 17 }}>{DIFFICULTY_LABEL[d]}</Text>
              <Text style={{ width: 90, color: ink.faint, fontSize: 15 }}>{solved} solved</Text>
              <Text style={{ width: 72, textAlign: 'right', color: best !== null ? ink.pencil : ink.faint, ...digitText, fontSize: 18 }}>
                {best !== null ? formatTime(best) : '—'}
              </Text>
            </View>
          );
        })}
      </Section>

      <Section ink={ink} title="Play">
        <View style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name="warning" size={20} color={ink.accent} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: ink.graphite, fontSize: 17 }}>Show mistakes</Text>
            <Text style={{ color: ink.faint, fontSize: 13 }}>{settings.showMistakes ? 'Mark wrong numbers as you place them.' : 'Only numbers that repeat are marked.'}</Text>
          </View>
          <Switch value={settings.showMistakes} accessibilityLabel="Show mistakes"
            onValueChange={(v) => { hapticSelection(); updateSettings({ showMistakes: v }); }} />
        </View>
      </Section>

      <Section ink={ink} title="About">
        <Row ink={ink} icon="privacy" label="Privacy" onPress={() => void Linking.openURL(LINKS.privacy)} />
        <View style={{ height: 1, backgroundColor: ink.rule }} />
        <Row ink={ink} icon="info" label="Support" onPress={() => void Linking.openURL(LINKS.support)} />
        <View style={{ height: 1, backgroundColor: ink.rule }} />
        <Row ink={ink} icon="delete" label="Reset statistics" tone={ink.wrong} onPress={confirmReset} />
      </Section>

      <Text style={{ color: ink.faint, fontSize: 13, textAlign: 'center' }}>
        Gridwell {version} · No ads, no account. Everything stays on this device.
      </Text>
    </ScrollView>
  );
}
