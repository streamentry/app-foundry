import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useHoistTheme } from '../src/ui/theme';
import { t } from '../src/i18n';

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
        <Stack.Screen name="index" options={{ headerShown: false, title: t.titles.route }} />
        <Stack.Screen name="building/[id]" options={{ title: '' }} />
        <Stack.Screen name="unit/[id]" options={{ title: '' }} />
        <Stack.Screen name="building-form" options={{ title: t.titles.building, presentation: 'modal' }} />
        <Stack.Screen name="unit-form" options={{ title: t.titles.unit, presentation: 'modal' }} />
        <Stack.Screen name="task-form" options={{ title: t.titles.task, presentation: 'modal' }} />
        <Stack.Screen name="task-picker" options={{ title: t.titles.addTasks, presentation: 'modal' }} />
        <Stack.Screen name="visit-form" options={{ title: t.titles.visit, presentation: 'modal' }} />
        <Stack.Screen name="finding/[id]" options={{ title: t.titles.finding, presentation: 'modal' }} />
        <Stack.Screen name="templates" options={{ title: t.titles.templates }} />
        <Stack.Screen name="template-form" options={{ title: t.titles.template, presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: t.titles.settings }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
    </TelemetryProvider>
  );
}
