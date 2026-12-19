import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { t } from '../src/i18n';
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
        <Stack.Screen name="index" options={{ headerShown: false, title: t.appName }} />
        <Stack.Screen name="settings" options={{ title: t.settings }} />
        <Stack.Screen name="people" options={{ title: t.people }} />
        <Stack.Screen name="medications" options={{ title: t.medications }} />
        <Stack.Screen name="medication/[id]" options={{ title: '' }} />
        <Stack.Screen name="summary" options={{ title: t.summary }} />
        <Stack.Screen name="result-form" options={{ title: t.result, presentation: 'modal' }} />
        <Stack.Screen name="test-form" options={{ title: t.test, presentation: 'modal' }} />
        <Stack.Screen name="person-form" options={{ title: t.person, presentation: 'modal' }} />
        <Stack.Screen name="medication-form" options={{ title: t.medication, presentation: 'modal' }} />
        <Stack.Screen name="dose-form" options={{ title: t.changeDose, presentation: 'modal' }} />
        <Stack.Screen name="stop-form" options={{ title: t.stopMedication, presentation: 'modal' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
  );
}
