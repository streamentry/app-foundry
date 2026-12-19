import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useBeadTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useBeadTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Continuity' }} />
          <Stack.Screen name="welder/[id]" options={{ title: '' }} />
          <Stack.Screen name="welder-form" options={{ title: 'Welder', presentation: 'modal' }} />
          <Stack.Screen name="qualification-form" options={{ title: 'Qualified process', presentation: 'modal' }} />
          <Stack.Screen name="inspect" options={{ title: 'Log inspection', presentation: 'modal' }} />
          <Stack.Screen name="projects" options={{ title: 'Projects' }} />
          <Stack.Screen name="project/[id]" options={{ title: '' }} />
          <Stack.Screen name="project-form" options={{ title: 'Project', presentation: 'modal' }} />
          <Stack.Screen name="ticket/[id]" options={{ title: 'Ticket' }} />
          <Stack.Screen name="defect-types" options={{ title: 'Defect types' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
