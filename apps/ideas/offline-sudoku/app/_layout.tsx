import { Stack } from 'expo-router';
import { TelemetryProvider } from '@foundry/telemetry';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
export default function Layout() {
  const dark = useColorScheme() === 'dark';
  return (
    <TelemetryProvider>
      <Stack screenOptions={{ headerShown: false }} />
      <StatusBar style={dark ? 'light' : 'dark'} />
    </TelemetryProvider>
  );
}
