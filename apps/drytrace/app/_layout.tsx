import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useDryTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useDryTheme();
  return (
    <TelemetryProvider>
    <AppStateProvider>
      <Stack
        screenOptions={{
          statusBarStyle: dark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: p.canvas },
          headerTintColor: p.accent,
          headerTitleStyle: { color: p.ink, fontFamily: fonts.display, fontWeight: '700' },
          contentStyle: { backgroundColor: p.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Jobs' }} />
        <Stack.Screen name="job/[id]" options={{ title: '' }} />
        <Stack.Screen name="point/[id]" options={{ title: 'Moisture point' }} />
        <Stack.Screen name="job-form" options={{ title: 'Job', presentation: 'modal' }} />
        <Stack.Screen name="room-form" options={{ title: 'Room', presentation: 'modal' }} />
        <Stack.Screen name="point-form" options={{ title: 'Moisture point', presentation: 'modal' }} />
        <Stack.Screen name="readings" options={{ title: "Today's readings", presentation: 'modal' }} />
        <Stack.Screen name="reading-form" options={{ title: 'Reading', presentation: 'modal' }} />
        <Stack.Screen name="equipment-form" options={{ title: 'Equipment', presentation: 'modal' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
    </TelemetryProvider>
  );
}
