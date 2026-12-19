import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useFlareTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useFlareTheme();
  return (
    <TelemetryProvider>
    <AppStateProvider>
      <Stack
        screenOptions={{
          statusBarStyle: dark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink, fontWeight: '700' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'FlareCheck' }} />
        <Stack.Screen name="site/[id]" options={{ title: '' }} />
        <Stack.Screen name="site-form" options={{ title: 'Site', presentation: 'modal' }} />
        <Stack.Screen name="new-inspection" options={{ title: 'New inspection', presentation: 'modal' }} />
        <Stack.Screen name="walk/[id]" options={{ title: 'Inspection' }} />
        <Stack.Screen name="report/[id]" options={{ title: 'Report' }} />
        <Stack.Screen name="deficiencies" options={{ title: 'Open deficiencies' }} />
        <Stack.Screen name="deficiency/[id]" options={{ title: 'Deficiency', presentation: 'modal' }} />
        <Stack.Screen name="checklists" options={{ title: 'Checklists' }} />
        <Stack.Screen name="checklist/[id]" options={{ title: 'Checklist' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
    </TelemetryProvider>
  );
}
