import { Linking, Pressable, ScrollView, Text, View, useColorScheme } from 'react-native';
import Constants from 'expo-constants';
import { TelemetryConsentToggle } from '@foundry/telemetry';
import { Icon, type IconName } from '@foundry/icons';
import { hapticSelection } from '../src/haptics';
import { LINKS } from '../src/links';
import { locale, t } from '../src/i18n';
import { PRECISIONS, setPrecision } from '../src/state';
import { update, useStore } from '../src/store';
import { dark, light, numberText, type Ink } from '../src/theme';

function Section({ ink, title, children }: { ink: Ink; title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ color: ink.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1, paddingHorizontal: 4 }}>{title.toLocaleUpperCase()}</Text>
      <View style={{ backgroundColor: ink.plate, borderRadius: 18, borderWidth: 1, borderColor: ink.rule, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

function LinkRow({ ink, icon, label, url, first }: { ink: Ink; icon: IconName; label: string; url: string; first?: boolean }) {
  return (
    <Pressable onPress={() => void Linking.openURL(url).catch(() => undefined)} accessibilityRole="link" accessibilityLabel={label}
      style={({ pressed }) => ({ minHeight: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12,
        backgroundColor: pressed ? ink.keyPressed : 'transparent', borderTopWidth: first ? 0 : 1, borderColor: ink.rule })}>
      <Icon name={icon} size={20} color={ink.signal} />
      <Text style={{ flex: 1, color: ink.ink, fontSize: 17 }}>{label}</Text>
      <Icon name="chevronRight" size={16} color={ink.muted} />
    </Pressable>
  );
}

export default function SettingsScreen() {
  const ink = useColorScheme() === 'dark' ? dark : light;
  const { converter: state } = useStore();
  const version = Constants.expoConfig?.version ?? '';

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 24 }}>
      <Section ink={ink} title={t.precision}>
        <View style={{ padding: 12, gap: 10 }}>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 8 }}>
            {PRECISIONS.map((p) => {
              const on = p === state.precision;
              return (
                <Pressable key={p} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={t.digits(p)}
                  onPress={() => { if (!on) { hapticSelection(); update(setPrecision(state, p)); } }}
                  style={({ pressed }) => ({ flex: 1, minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
                    backgroundColor: on ? ink.ink : pressed ? ink.keyPressed : ink.plateRaised, borderWidth: 1, borderColor: on ? ink.ink : ink.rule })}>
                  <Text style={{ color: on ? ink.ground : ink.ink, fontSize: 15, fontWeight: on ? '700' : '500', textAlign: 'center', ...numberText }}>{t.digits(p)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: ink.muted, fontSize: 13 }}>{t.precisionHint}</Text>
        </View>
      </Section>

      <Section ink={ink} title={t.about}>
        <View style={{ paddingHorizontal: 16 }}>
          <TelemetryConsentToggle p={{ ink: ink.ink, muted: ink.muted, accent: ink.signal, border: ink.rule, surface: ink.plate }} locale={locale} />
        </View>
        <LinkRow ink={ink} icon="privacy" label={t.privacy} url={LINKS.privacy} />
        <LinkRow ink={ink} icon="info" label={t.support} url={LINKS.support} />
        <LinkRow ink={ink} icon="document" label={t.terms} url={LINKS.terms} />
      </Section>

      <View style={{ gap: 6, alignItems: 'center' }}>
        <Icon name="offline" size={22} color={ink.muted} />
        <Text style={{ color: ink.muted, fontSize: 13, textAlign: 'center' }}>Swapscale {version} · {t.footer}</Text>
        <Text style={{ color: ink.muted, fontSize: 13, textAlign: 'center' }}>{t.noCurrency}</Text>
      </View>
    </ScrollView>
  );
}
