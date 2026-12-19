import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useBidTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useBidTheme();
  return (
    <TelemetryProvider>
      <AppStateProvider>
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: p.canvas },
            headerTintColor: p.accent,
            headerTitleStyle: { color: p.ink, fontFamily: fonts.heading, fontWeight: '700' },
            contentStyle: { backgroundColor: p.canvas },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Quotes' }} />
          <Stack.Screen name="quote/[id]" options={{ title: '' }} />
          <Stack.Screen name="quote-form" options={{ title: 'Quote', presentation: 'modal' }} />
          <Stack.Screen name="room-form" options={{ title: 'Room', presentation: 'modal' }} />
          <Stack.Screen name="rates-form" options={{ title: 'Rates and paint', presentation: 'modal' }} />
          <Stack.Screen name="decision" options={{ title: 'Record', presentation: 'modal' }} />
          <Stack.Screen name="breakdown" options={{ title: 'Breakdown', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
