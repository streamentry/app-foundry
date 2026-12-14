import { Pressable, Switch, Text, View } from 'react-native';
import type { Palette } from '@foundry/design-system';
import { Icon } from '@foundry/icons';
import { useTelemetryConsent } from './provider.tsx';

/**
 * The opt-in setting. Mount it once, in Settings or the app's "Your data" section.
 * It renders nothing unless this build has telemetry configured, so mounting it is always safe.
 */
export function TelemetryConsentToggle({
  p,
  title = 'Share usage data',
  caption = 'Counts opens and feature use with a random ID. Never your entries.',
}: {
  p: Palette;
  title?: string;
  caption?: string;
}) {
  const { available, granted, setGranted } = useTelemetryConsent();
  if (!available) return null;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityHint={caption}
      accessibilityState={{ checked: granted }}
      onPress={() => setGranted(!granted)}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        minHeight: 56,
        paddingVertical: 8,
      }}
    >
      <Icon name="privacy" size={22} color={p.accent} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: p.ink, fontSize: 16, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: p.muted, fontSize: 13, lineHeight: 18 }}>{caption}</Text>
      </View>
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Switch
          value={granted}
          trackColor={{ false: p.border, true: p.accent }}
          thumbColor={p.surface}
        />
      </View>
    </Pressable>
  );
}
