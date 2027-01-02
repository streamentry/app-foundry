import { useEffect } from 'react';
import { Platform } from 'react-native';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { useDemoRoute } from '../src/demo/route';
import { t } from '../src/i18n';
import { configureNotifications } from '../src/services/notifications.ts';
import { useNotificationRoute } from '../src/services/useNotificationRoute.ts';
import { AppStateProvider } from '../src/state/AppState';
import { IconButton } from '../src/ui/components';
import { DARK, LIGHT, type HoldPalette } from '../src/ui/palette.ts';
import { fonts, useHoldTheme } from '../src/ui/theme.ts';
import { APP_EVENTS } from '../src/usage.ts';

const CloseButton = () => <IconButton testID="close-sheet" icon="close" tone="muted" label={t('common.close')} onPress={() => router.back()} />;

/** iOS form sheet with a detent; Android uses the standard modal. Both have a close button. */
const SHEET = {
  ...(Platform.OS === 'ios'
    ? { presentation: 'formSheet' as const, sheetAllowedDetents: [0.97], sheetGrabberVisible: true }
    : { presentation: 'modal' as const }),
  headerLeft: CloseButton,
  headerBackVisible: false,
};

/** What the navigator draws itself: the colour behind a page that slides in, and light or dark buttons in the title bar. */
const navigatorTheme = (base: typeof DefaultTheme, p: HoldPalette): typeof DefaultTheme => ({
  ...base,
  colors: { ...base.colors, primary: p.accent, background: p.canvas, card: p.canvas, text: p.ink, border: p.rule },
});
const NAVIGATOR = { light: navigatorTheme(DefaultTheme, LIGHT), dark: navigatorTheme(DarkTheme, DARK) };

/**
 * Black or white behind the app, as the system is now. On iOS this also deletes the light start colour that 1.0.0 stored on
 * the device, which flashed at every start in dark mode.
 */
const useSystemBackground = (dark: boolean) => {
  useEffect(() => { SystemUI.setBackgroundColorAsync(null).catch(() => undefined); }, [dark]);
};

export default function RootLayout() {
  const { p, dark } = useHoldTheme();
  useEffect(() => { configureNotifications(); }, []);
  useSystemBackground(dark);
  useDemoRoute();
  useNotificationRoute();
  return (
    <TelemetryProvider events={APP_EVENTS}>
      <AppStateProvider>
        <ThemeProvider value={dark ? NAVIGATOR.dark : NAVIGATOR.light}>
          <Stack
            screenOptions={{
              statusBarStyle: dark ? 'light' : 'dark',
              headerShadowVisible: false,
              headerStyle: { backgroundColor: p.canvas },
              headerTintColor: p.accent,
              headerTitleStyle: { color: p.ink, fontFamily: fonts.body, fontWeight: '700' },
              headerBackButtonDisplayMode: 'minimal',
              contentStyle: { backgroundColor: p.canvas },
            }}
          >
            <Stack.Screen name="index" options={{ headerShown: false, title: t('nav.today') }} />
            <Stack.Screen name="record" options={{ title: '', ...SHEET }} />
            <Stack.Screen name="unit-form" options={{ title: t('nav.unit'), ...SHEET }} />
            <Stack.Screen name="report" options={{ title: t('nav.report'), ...SHEET }} />
            <Stack.Screen name="tasks" options={{ title: t('nav.editTasks'), ...SHEET }} />
            <Stack.Screen name="units" options={{ title: t('nav.units') }} />
            <Stack.Screen name="history" options={{ title: '' }} />
            <Stack.Screen name="checklist" options={{ title: t('tile.checklist') }} />
            <Stack.Screen name="log" options={{ title: t('nav.log') }} />
            <Stack.Screen name="actions" options={{ title: '' }} />
            <Stack.Screen name="settings" options={{ title: t('nav.settings') }} />
            <Stack.Screen name="reminders" options={{ title: t('nav.reminders') }} />
            <Stack.Screen name="language" options={{ title: t('nav.language') }} />
          </Stack>
        </ThemeProvider>
        <StatusBar style={dark ? 'light' : 'dark'} />
      </AppStateProvider>
    </TelemetryProvider>
  );
}
