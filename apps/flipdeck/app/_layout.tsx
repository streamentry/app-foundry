import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { dark, display, light } from '../src/theme';

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const t = isDark ? dark : light;
  return (
    <>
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
        <Stack.Screen name="deck" options={{ title: 'Deck' }} />
        <Stack.Screen name="study" options={{ title: 'Study', gestureEnabled: false }} />
        <Stack.Screen name="new-deck" options={{ presentation: 'modal', title: 'New deck' }} />
        <Stack.Screen name="card" options={{ presentation: 'modal', title: 'Card' }} />
        <Stack.Screen name="bulk" options={{ presentation: 'modal', title: 'Paste cards' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}
