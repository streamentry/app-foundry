import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useLabTheme } from '../src/ui/theme';

export default function RootLayout() {
  return (
    <TelemetryProvider>
      <Shell />
    </TelemetryProvider>
  );
}

function Shell() {
  const { p, dark } = useLabTheme();
  return (
    <AppStateProvider>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink, fontWeight: '700' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'LabTrend' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="people" options={{ title: 'People' }} />
        <Stack.Screen name="medications" options={{ title: 'Medications' }} />
        <Stack.Screen name="medication/[id]" options={{ title: '' }} />
        <Stack.Screen name="summary" options={{ title: 'Summary' }} />
        <Stack.Screen name="result-form" options={{ title: 'Result', presentation: 'modal' }} />
        <Stack.Screen name="test-form" options={{ title: 'Test', presentation: 'modal' }} />
        <Stack.Screen name="person-form" options={{ title: 'Person', presentation: 'modal' }} />
        <Stack.Screen name="medication-form" options={{ title: 'Medication', presentation: 'modal' }} />
        <Stack.Screen name="dose-form" options={{ title: 'Change dose', presentation: 'modal' }} />
        <Stack.Screen name="stop-form" options={{ title: 'Stop medication', presentation: 'modal' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
  );
}
