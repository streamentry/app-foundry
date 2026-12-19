import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useChartTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useChartTheme();
  return (
    <TelemetryProvider>
      <AppStateProvider>
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: p.canvas },
            headerTintColor: p.accent,
            headerTitleStyle: { color: p.ink, fontFamily: fonts.title, fontWeight: '700' },
            contentStyle: { backgroundColor: p.canvas },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Vessels' }} />
          <Stack.Screen name="vessel/[id]" options={{ title: '' }} />
          <Stack.Screen name="item/[id]" options={{ title: '' }} />
          <Stack.Screen name="vessel-form" options={{ title: 'Vessel', presentation: 'modal' }} />
          <Stack.Screen name="item-form" options={{ title: 'Service item', presentation: 'modal' }} />
          <Stack.Screen name="entry-form" options={{ title: 'Log service', presentation: 'modal' }} />
          <Stack.Screen name="reading-form" options={{ title: 'Hour meter', presentation: 'modal' }} />
          <Stack.Screen name="equipment-form" options={{ title: 'Equipment date', presentation: 'modal' }} />
          <Stack.Screen name="pro" options={{ title: 'HullLedger Pro', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
