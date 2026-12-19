import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useBenchTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useBenchTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'AmpBench' }} />
          <Stack.Screen name="ohm" options={{ title: "Ohm's law and power" }} />
          <Stack.Screen name="vdrop" options={{ title: 'Voltage drop' }} />
          <Stack.Screen name="awg" options={{ title: 'Circular mils / AWG' }} />
          <Stack.Screen name="save" options={{ title: 'Save to a job sheet', presentation: 'modal' }} />
          <Stack.Screen name="sheets" options={{ title: 'Job sheets' }} />
          <Stack.Screen name="sheet/[id]" options={{ title: '' }} />
          <Stack.Screen name="sheet-form" options={{ title: 'Job sheet', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
