import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useWalkTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useWalkTheme();
  return (
    <TelemetryProvider>
      <AppStateProvider>
        <Stack
          screenOptions={{
            statusBarStyle: dark ? 'light' : 'dark',
            headerShadowVisible: false,
            headerStyle: { backgroundColor: p.canvas },
            headerTintColor: p.accent,
            headerTitleStyle: { color: p.ink, fontFamily: fonts.serif, fontWeight: '700' },
            contentStyle: { backgroundColor: p.canvas },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Bids' }} />
          <Stack.Screen name="bid/[id]" options={{ title: '' }} />
          <Stack.Screen name="room/[id]" options={{ title: '' }} />
          <Stack.Screen name="bid-form" options={{ title: 'Bid', presentation: 'modal' }} />
          <Stack.Screen name="room-form" options={{ title: 'Room', presentation: 'modal' }} />
          <Stack.Screen name="line-form" options={{ title: 'Line', presentation: 'modal' }} />
          <Stack.Screen name="selection-form" options={{ title: 'Client choice', presentation: 'modal' }} />
          <Stack.Screen name="accept-form" options={{ title: 'Acceptance', presentation: 'modal' }} />
          <Stack.Screen name="reason-form" options={{ title: 'Reason', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
