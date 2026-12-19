import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useBorderTheme } from '../src/ui/theme';

export default function RootLayout() {
  return (
    <TelemetryProvider>
      <Shell />
    </TelemetryProvider>
  );
}

function Shell() {
  const { p, dark } = useBorderTheme();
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
        <Stack.Screen name="index" options={{ headerShown: false, title: 'BorderBook' }} />
        <Stack.Screen name="trips" options={{ title: 'Trips' }} />
        <Stack.Screen name="plan" options={{ title: 'Plan' }} />
        <Stack.Screen name="balances" options={{ title: 'Balances' }} />
        <Stack.Screen name="account" options={{ title: '' }} />
        <Stack.Screen name="summary" options={{ title: 'Share' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="trip-form" options={{ title: 'Trip', presentation: 'modal' }} />
        <Stack.Screen name="rule-form" options={{ title: 'Rule', presentation: 'modal' }} />
        <Stack.Screen name="account-form" options={{ title: 'Account', presentation: 'modal' }} />
        <Stack.Screen name="entry-form" options={{ title: 'Balance', presentation: 'modal' }} />
        <Stack.Screen name="rate-form" options={{ title: 'Rate', presentation: 'modal' }} />
        <Stack.Screen name="threshold-form" options={{ title: 'Threshold', presentation: 'modal' }} />
        <Stack.Screen name="place-picker" options={{ title: 'Places', presentation: 'modal' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
  );
}
