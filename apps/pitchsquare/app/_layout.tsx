import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, usePitchTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = usePitchTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Roof jobs' }} />
          <Stack.Screen name="job/[id]" options={{ title: '' }} />
          <Stack.Screen name="job-form" options={{ title: 'Job', presentation: 'modal' }} />
          <Stack.Screen name="plane-form" options={{ title: 'Roof plane', presentation: 'modal' }} />
          <Stack.Screen name="linear-form" options={{ title: 'Linear measures', presentation: 'modal' }} />
          <Stack.Screen name="line-form" options={{ title: 'Estimate line', presentation: 'modal' }} />
          <Stack.Screen name="prices" options={{ title: 'Price list' }} />
          <Stack.Screen name="price-form" options={{ title: 'Price item', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
