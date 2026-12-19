import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useBinderTheme } from '../src/ui/theme';

const modal = { presentation: 'modal' } as const;

export default function RootLayout() {
  return (
    <TelemetryProvider>
      <Shell />
    </TelemetryProvider>
  );
}

function Shell() {
  const { p, dark } = useBinderTheme();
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
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Binder' }} />
        <Stack.Screen name="meeting/[id]" options={{ title: 'Meeting' }} />
        <Stack.Screen name="incident/[id]" options={{ title: 'Incident' }} />
        <Stack.Screen name="claim/[id]" options={{ title: 'Claim' }} />
        <Stack.Screen name="actions" options={{ title: 'Open actions' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="meeting-form" options={{ title: 'Meeting', ...modal }} />
        <Stack.Screen name="action-form" options={{ title: 'Action item', ...modal }} />
        <Stack.Screen name="reason-form" options={{ title: 'Reason', ...modal }} />
        <Stack.Screen name="incident-form" options={{ title: 'Incident', ...modal }} />
        <Stack.Screen name="claim-form" options={{ title: 'Claim', ...modal }} />
        <Stack.Screen name="claim-date" options={{ title: 'Claim date', ...modal }} />
        <Stack.Screen name="claim-outcome" options={{ title: 'Outcome', ...modal }} />
        <Stack.Screen name="claims-report" options={{ title: 'Claims PDF', ...modal }} />
        <Stack.Screen name="child-form" options={{ title: 'Child', ...modal }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
  );
}
