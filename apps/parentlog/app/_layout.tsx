import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useLogTheme } from '../src/ui/theme';

/** iOS bottom sheet for the type picker; Android uses the standard modal. */
const SHEET = Platform.OS === 'ios'
  ? { presentation: 'formSheet' as const, sheetAllowedDetents: [0.5], sheetGrabberVisible: true }
  : { presentation: 'modal' as const };

export default function RootLayout() {
  return (
    <TelemetryProvider>
      <Shell />
    </TelemetryProvider>
  );
}

function Shell() {
  const { p, dark } = useLogTheme();
  return (
    <AppStateProvider>
      <Stack
        screenOptions={{
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink, fontWeight: '600' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Log' }} />
        <Stack.Screen name="entry/[id]" options={{ title: '' }} />
        <Stack.Screen name="expenses" options={{ title: 'Shared expenses' }} />
        <Stack.Screen name="report" options={{ title: 'Share a report' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="log" options={{ title: 'Log', ...SHEET }} />
        <Stack.Screen name="handover-form" options={{ title: 'Handover', presentation: 'modal' }} />
        <Stack.Screen name="incident-form" options={{ title: 'Incident', presentation: 'modal' }} />
        <Stack.Screen name="expense-form" options={{ title: 'Expense', presentation: 'modal' }} />
        <Stack.Screen name="note-form" options={{ title: 'Note', presentation: 'modal' }} />
        <Stack.Screen name="withdraw-form" options={{ title: 'Withdraw', presentation: 'modal' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
  );
}
