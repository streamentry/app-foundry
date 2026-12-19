import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useTailTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useTailTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Next due' }} />
          <Stack.Screen name="item/[id]" options={{ title: '' }} />
          <Stack.Screen name="entry/[id]" options={{ title: 'Logbook entry' }} />
          <Stack.Screen name="logbook" options={{ title: 'Logbook' }} />
          <Stack.Screen name="aircraft-form" options={{ title: 'Aircraft', presentation: 'modal' }} />
          <Stack.Screen name="tach-form" options={{ title: 'Update tach', presentation: 'modal' }} />
          <Stack.Screen name="item-form" options={{ title: 'Item', presentation: 'modal' }} />
          <Stack.Screen name="log-form" options={{ title: 'Log maintenance', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
