import { Pressable, Switch, Text, View } from 'react-native';
import type { Palette } from '@foundry/design-system';
import { Icon } from '@foundry/icons';
import { useTelemetryConsent } from './provider.tsx';
import { switchText } from './strings.ts';

/** The colours the switch row needs. Any app palette with these roles works. */
export type TelemetrySwitchPalette = Pick<Palette, 'ink' | 'muted' | 'accent' | 'border' | 'surface'>;

function deviceLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

/**
 * The "Share anonymous usage statistics" switch. Mount it once, in the app's Settings.
 * It is on by default and turning it off stops collection, clears the queue and the install ID.
 * It renders nothing when the build has no telemetry configuration, because then nothing is collected.
 * Text comes in every Foundry language: pass the app's own language as `locale`, or the device
 * language is used. `title` and `caption` override the text.
 */
export function TelemetryConsentToggle({
  p,
  locale,
  title,
  caption,
}: {
  p: TelemetrySwitchPalette;
  locale?: string;
  title?: string;
  caption?: string;
}) {
  const { available, granted, setGranted } = useTelemetryConsent();
  if (!available) return null;
  const text = switchText(locale ?? deviceLocale());
  const label = title ?? text.title;
  const hint = caption ?? text.caption;
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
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
        <Text style={{ color: p.ink, fontSize: 16, fontWeight: '700' }}>{label}</Text>
        <Text style={{ color: p.muted, fontSize: 13, lineHeight: 18 }}>{hint}</Text>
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
