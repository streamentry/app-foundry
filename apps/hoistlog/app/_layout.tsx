import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useHoistTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useHoistTheme();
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
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Route' }} />
        <Stack.Screen name="building/[id]" options={{ title: '' }} />
        <Stack.Screen name="unit/[id]" options={{ title: '' }} />
        <Stack.Screen name="building-form" options={{ title: 'Building', presentation: 'modal' }} />
        <Stack.Screen name="unit-form" options={{ title: 'Unit', presentation: 'modal' }} />
        <Stack.Screen name="task-form" options={{ title: 'Task', presentation: 'modal' }} />
        <Stack.Screen name="task-picker" options={{ title: 'Add tasks', presentation: 'modal' }} />
        <Stack.Screen name="visit-form" options={{ title: 'Log visit', presentation: 'modal' }} />
        <Stack.Screen name="finding/[id]" options={{ title: 'Finding', presentation: 'modal' }} />
        <Stack.Screen name="templates" options={{ title: 'Task templates' }} />
        <Stack.Screen name="template-form" options={{ title: 'Template', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
    </TelemetryProvider>
  );
}
