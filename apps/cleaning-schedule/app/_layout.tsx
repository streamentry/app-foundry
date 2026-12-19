import { Stack } from 'expo-router';
import { TelemetryProvider } from '@foundry/telemetry';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { useProductTheme } from '@foundry/mobile-kit';

export default function RootLayout() {
  const { p } = useProductTheme('cleaning-schedule');
  const dark = useColorScheme() === 'dark';
  return <TelemetryProvider>
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.canvas } }} />
    <StatusBar style={dark ? 'light' : 'dark'} />
  </TelemetryProvider>;
}
