import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { dark, light } from '../src/theme';

export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const ink = isDark ? dark : light;
  return (
    <>
      <Stack
        screenOptions={{
          statusBarStyle: isDark ? 'light' : 'dark',
          headerShadowVisible: false,
          headerStyle: { backgroundColor: ink.paper },
          headerTintColor: ink.accent,
          headerTitleStyle: { color: ink.graphite, fontWeight: '700' },
          contentStyle: { backgroundColor: ink.paper },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, title: 'Gridwell' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}
