import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { fonts, useSweepTheme } from '../src/ui/theme';

export default function RootLayout() {
  const { p, dark } = useSweepTheme();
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
          <Stack.Screen name="index" options={{ headerShown: false, title: 'Today' }} />
          <Stack.Screen name="site/[id]" options={{ title: '' }} />
          <Stack.Screen name="visit/[id]" options={{ title: 'Visit' }} />
          <Stack.Screen name="history/[id]" options={{ title: 'History' }} />
          <Stack.Screen name="report/[id]" options={{ title: 'Report' }} />
          <Stack.Screen name="site-form" options={{ title: 'Site', presentation: 'modal' }} />
          <Stack.Screen name="checklist-form" options={{ title: 'Checklist', presentation: 'modal' }} />
          <Stack.Screen name="pick-site" options={{ title: 'Which site?', presentation: 'modal' }} />
          <Stack.Screen name="task-result" options={{ title: 'Task', presentation: 'modal' }} />
          <Stack.Screen name="visit-details" options={{ title: 'Visit details', presentation: 'modal' }} />
          <Stack.Screen name="close-visit" options={{ title: 'Close visit', presentation: 'modal' }} />
          <Stack.Screen name="addendum-form" options={{ title: 'Addendum', presentation: 'modal' }} />
          <Stack.Screen name="void-form" options={{ title: 'Void visit', presentation: 'modal' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        </Stack>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
