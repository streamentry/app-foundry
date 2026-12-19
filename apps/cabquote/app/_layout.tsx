import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useCabTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useCabTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Jobs' }} />
          <Stack.Screen name="quote/[id]" options={{ title: '' }} />
          <Stack.Screen name="invoice/[id]" options={{ title: '' }} />
          <Stack.Screen name="price-book" options={{ title: 'Price book' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="quote-new" options={{ title: 'New quote', presentation: 'modal' }} />
          <Stack.Screen name="quote-details" options={{ title: 'Quote details', presentation: 'modal' }} />
          <Stack.Screen name="line-form" options={{ title: 'Line', presentation: 'modal' }} />
          <Stack.Screen name="accept-form" options={{ title: 'Acceptance record', presentation: 'modal' }} />
          <Stack.Screen name="payment-form" options={{ title: 'Record', presentation: 'modal' }} />
          <Stack.Screen name="void-form" options={{ title: 'Void', presentation: 'modal' }} />
          <Stack.Screen name="timer-confirm" options={{ title: 'Visit time', presentation: 'modal' }} />
          <Stack.Screen name="item-form" options={{ title: 'Price book item', presentation: 'modal' }} />
          <Stack.Screen name="customer-form" options={{ title: 'Customer', presentation: 'modal' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
