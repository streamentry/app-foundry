import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { configureNotifications } from '../src/services/reminders.ts';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useHoldTheme } from '../src/ui/theme.ts';

/** iOS form sheet with detents; Android uses the standard modal (bottom-sheet styled by the system). */
const SHEET = Platform.OS === 'ios'
  ? { presentation: 'formSheet' as const, sheetAllowedDetents: [0.96], sheetGrabberVisible: true }
  : { presentation: 'modal' as const };

export default function RootLayout() {
  const { p, dark } = useHoldTheme();
  useEffect(() => { configureNotifications(); }, []);
  return (
    <TelemetryProvider>
    <AppStateProvider>
      <Stack
        screenOptions={{
          statusBarStyle: dark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink, fontFamily: fonts.body, fontWeight: '700' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Today' }} />
        <Stack.Screen name="record" options={{ title: 'Record', ...SHEET }} />
        <Stack.Screen name="unit-form" options={{ title: 'Unit', ...SHEET }} />
        <Stack.Screen name="tasks" options={{ title: 'Edit tasks', presentation: 'modal' }} />
        <Stack.Screen name="units" options={{ title: 'Units' }} />
        <Stack.Screen name="checklist" options={{ title: 'Daily checklist' }} />
        <Stack.Screen name="log" options={{ title: 'Log' }} />
        <Stack.Screen name="actions" options={{ title: 'Corrective actions' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
    </TelemetryProvider>
  );
}
