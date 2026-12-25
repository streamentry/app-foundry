import { useEffect } from 'react';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { TelemetryProvider } from '@foundry/telemetry';
import { useOpening } from '../src/device/opening.ts';
import { dropAllParcels } from '../src/device/parcel.ts';
import { STENCIL, useStill, useTint } from '../src/pieces/look.ts';
import { retry } from '../src/shelf/pictures.ts';
import { open, useShelf } from '../src/shelf/store.ts';

/** Coarse counts with constant names, never anything the user entered (docs/TELEMETRY.md). */
const EVENTS = ['feature_used'] as const;

open();
retry();
dropAllParcels();

/** Every page names itself; only the two without a header are set up here. */
export default function Root() {
  useOpening(useShelf().phase === 'ready');
  return (
    <TelemetryProvider events={EVENTS}>
      <Pages />
    </TelemetryProvider>
  );
}

function Pages() {
  const { ground, ink } = useTint();
  const still = useStill();
  const atCamera = usePathname() === '/walk';
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(ground).catch(() => undefined);
  }, [ground]);
  const header = { headerStyle: { backgroundColor: ground }, headerTintColor: ink };
  return (
    <>
      <StatusBar style={atCamera ? 'light' : 'auto'} />
      <Stack
        screenOptions={{
          ...header,
          title: '',
          headerTitleStyle: { ...STENCIL, fontSize: 20 },
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: ground },
          ...(still ? { animation: 'none' } : {}),
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="walk" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}
