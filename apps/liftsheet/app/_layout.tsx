import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useLiftTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useLiftTheme();
  return (
    <TelemetryProvider>
      <AppStateProvider>
        <Stack
          screenOptions={{
            statusBarStyle: dark ? 'light' : 'dark',
            headerShadowVisible: false,
            headerStyle: { backgroundColor: p.canvas },
            headerTintColor: p.accent,
            headerTitleStyle: { color: p.ink, fontFamily: fonts.heading, fontWeight: '700' },
            contentStyle: { backgroundColor: p.canvas },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Vehicles' }} />
          <Stack.Screen name="inspection/[id]" options={{ title: '' }} />
          <Stack.Screen name="estimate/[id]" options={{ title: '' }} />
          <Stack.Screen name="vehicle-form" options={{ title: 'Vehicle', presentation: 'modal' }} />
          <Stack.Screen name="item-form" options={{ title: 'System', presentation: 'modal' }} />
          <Stack.Screen name="line-form" options={{ title: 'Estimate line', presentation: 'modal' }} />
          <Stack.Screen name="decision" options={{ title: 'Decision record', presentation: 'modal' }} />
          <Stack.Screen name="rates" options={{ title: 'Shop rates', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
