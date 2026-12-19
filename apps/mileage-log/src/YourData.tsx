import { Text, View } from 'react-native';
import type { Palette } from '@foundry/design-system';
import { TelemetryConsentToggle, useTelemetryConsent } from '@foundry/telemetry';

/** "Your data" section with the usage statistics switch. Shows nothing when the build has no telemetry configuration. */
export function YourData({ p }: { p: Palette }) {
  const { available } = useTelemetryConsent();
  if (!available) return null;
  return (
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={{ color: p.ink, fontSize: 18, fontWeight: '800' }}>Your data</Text>
      <TelemetryConsentToggle p={p} locale="en" />
      <Text style={{ color: p.muted, fontSize: 12, lineHeight: 19 }}>
        Entries stay on this device. Anonymous usage statistics are on until you turn them off.
      </Text>
    </View>
  );
}
