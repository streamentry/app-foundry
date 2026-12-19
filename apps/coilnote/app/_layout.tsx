import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useCoilTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useCoilTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'CoilNote' }} />
          <Stack.Screen name="equipment/[id]" options={{ title: '' }} />
          <Stack.Screen name="equipment-form" options={{ title: 'Unit', presentation: 'modal' }} />
          <Stack.Screen name="pick-unit" options={{ title: 'Choose a unit', presentation: 'modal' }} />
          <Stack.Screen name="check" options={{ title: 'New check', presentation: 'modal' }} />
          <Stack.Screen name="visit/[id]" options={{ title: 'Visit' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
