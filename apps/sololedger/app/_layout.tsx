import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { TelemetryProvider } from '@foundry/telemetry';
import { AppStateProvider } from '../src/state/AppState';
import { useLedgerTheme } from '../src/ui/theme';

export default function RootLayout() {
  return (
    <TelemetryProvider>
      <Shell />
    </TelemetryProvider>
  );
}

function Shell() {
  const { p, dark } = useLedgerTheme();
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
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Tape' }} />
        <Stack.Screen name="entry/[id]" options={{ title: 'Entry' }} />
        <Stack.Screen name="quarter" options={{ title: 'Quarter' }} />
        <Stack.Screen name="rates" options={{ title: 'Tax rates' }} />
        <Stack.Screen name="categories" options={{ title: 'Categories' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
        <Stack.Screen name="entry-form" options={{ title: 'Entry', presentation: 'modal' }} />
        <Stack.Screen name="void-form" options={{ title: 'Void entry', presentation: 'modal' }} />
        <Stack.Screen name="reopen-form" options={{ title: 'Reopen quarter', presentation: 'modal' }} />
        <Stack.Screen name="rate-form" options={{ title: 'Tax rate', presentation: 'modal' }} />
        <Stack.Screen name="category-form" options={{ title: 'Category', presentation: 'modal' }} />
      </Stack>
      <StatusBar style={dark ? 'light' : 'dark'} />
    </AppStateProvider>
  );
}
