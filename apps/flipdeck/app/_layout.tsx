import { Stack } from 'expo-router';
import { TelemetryProvider } from '@foundry/telemetry';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { t as S } from '../src/i18n';
import { dark, display, light } from '../src/theme';

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const t = isDark ? dark : light;
  return (
    <TelemetryProvider>
      <Stack
        screenOptions={{
          statusBarStyle: isDark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: t.bg },
          headerTintColor: t.accent,
          headerTitleStyle: { color: t.ink, fontWeight: '800', fontFamily: display },
          contentStyle: { backgroundColor: t.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Flipdeck' }} />
        <Stack.Screen name="deck" options={{ title: S.deckTitle }} />
        <Stack.Screen name="study" options={{ title: S.studyTitle, gestureEnabled: false }} />
        <Stack.Screen name="new-deck" options={{ presentation: 'modal', title: S.newDeckTitle }} />
        <Stack.Screen name="card" options={{ presentation: 'modal', title: S.newCardTitle }} />
        <Stack.Screen name="bulk" options={{ presentation: 'modal', title: S.pasteTitle }} />
        <Stack.Screen name="settings" options={{ title: S.settingsTitle }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </TelemetryProvider>
  );
}
