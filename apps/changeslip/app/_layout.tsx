import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useSlipTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useSlipTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Projects' }} />
          <Stack.Screen name="project/[id]" options={{ title: '' }} />
          <Stack.Screen name="co/[id]" options={{ title: '' }} />
          <Stack.Screen name="project-form" options={{ title: 'Project', presentation: 'modal' }} />
          <Stack.Screen name="co-form" options={{ title: 'Change order', presentation: 'modal' }} />
          <Stack.Screen name="co-decision" options={{ title: 'Record', presentation: 'modal' }} />
          <Stack.Screen name="pick-project" options={{ title: 'Which project?', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
