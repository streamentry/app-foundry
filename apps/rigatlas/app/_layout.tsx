import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useAtlasTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useAtlasTheme();
  return (
    <TelemetryProvider>
      <AppStateProvider>
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerStyle: { backgroundColor: p.canvas },
            headerTintColor: p.accent,
            headerTitleStyle: { color: p.ink, fontFamily: fonts.display, fontWeight: '700' },
            contentStyle: { backgroundColor: p.canvas },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Atlas' }} />
          <Stack.Screen name="component/[id]" options={{ title: '' }} />
          <Stack.Screen name="rig-form" options={{ title: 'Rig', presentation: 'modal' }} />
          <Stack.Screen name="component-form" options={{ title: 'Component', presentation: 'modal' }} />
          <Stack.Screen name="service-form" options={{ title: 'Service', presentation: 'modal' }} />
          <Stack.Screen name="meter" options={{ title: 'Meter log', presentation: 'modal' }} />
          <Stack.Screen name="checklist" options={{ title: 'Checklist' }} />
          <Stack.Screen name="pro" options={{ title: 'RigAtlas Pro', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
