import React, { useState, useEffect, useRef } from 'react';
import { AppState, Platform, View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { read, write, allow, exportData, environment, alertAt } from './device';
import { TelemetryConsentToggle, useTelemetryConsent } from '@foundry/telemetry';
import { theme as c } from './theme';
export const name = 'StandFlow';
export const serif = Platform.OS === 'android' ? 'serif' : 'Georgia';
export const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  title: { color: c.ink, fontFamily: serif, fontSize: 37, letterSpacing: -1 },
  text: { color: c.ink, fontSize: c.size, lineHeight: c.size + 8 },
  small: { color: c.muted, fontSize: 16, lineHeight: 23 },
  tag: { color: c.muted, fontWeight: '700', fontSize: 13, letterSpacing: 1.4 },
  block: { backgroundColor: c.card, padding: 18, gap: 12, borderRadius: 22 },
  big: {
    color: c.ink,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    fontSize: 55,
    letterSpacing: -2,
  },
});
export function Button({
  label,
  act,
  primary = false,
  chosen = false,
  hint,
}: {
  label: string;
  act: () => void;
  primary?: boolean;
  chosen?: boolean;
  hint?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint || label}
      accessibilityState={{ selected: chosen }}
      onPress={act}
      style={({ pressed }) => ({
        flexGrow: 1,
        flexShrink: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: primary || chosen ? c.accent : c.card,
        minHeight: primary ? 60 : 50,
        minWidth: 48,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: primary || chosen ? c.accent : c.edge,
        borderRadius: c.radius,
        opacity: pressed ? 0.72 : 1,
      })}
    >
      <Text
        style={{
          fontWeight: '600',
          textAlign: 'center',
          fontSize: primary ? c.size + 2 : c.size - 1,
          color: primary || chosen ? c.on : c.ink,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
export function Choice({
  values,
  value,
  select,
  suffix = '',
}: {
  values: number[];
  value: number;
  select: (n: number) => void;
  suffix?: string;
}) {
  return (
    <View style={styles.row}>
      {values.map((n) => (
        <Button key={n} label={n + suffix} chosen={value === n} act={() => select(n)} />
      ))}
    </View>
  );
}
export function useLocal<T extends object>(fallback: T) {
  const [error, setError] = useState('');
  const [data, setData] = useState<T>(() => {
    try {
      const raw = read();
      return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
    } catch {
      return fallback;
    }
  });
  function update(next: T) {
    setData(next);
    try {
      write(JSON.stringify(next));
    } catch {
      setError('Storage unavailable. Keep this tab open.');
    }
  }
  return { data, update, error, setError };
}
export function useClock() {
  const [now, set] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 250);
    const sub = AppState.addEventListener('change', () => set(Date.now()));
    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, []);
  return now;
}
export function useReminder(
  active: boolean,
  at: number,
  body: string,
  setError: (s: string) => void,
  daily = false,
) {
  useEffect(() => {
    let current = true;
    alertAt(active ? at : 0, body, daily).catch(() => {
      if (current) setError('Could not update alerts. Check device permissions.');
    });
    return () => {
      current = false;
    };
  }, [active, at, body, daily, setError]);
}
export function AlertControl({ on, change }: { on: boolean; change: (b: boolean) => void }) {
  const [error, setError] = useState('');
  return (
    <View style={{ gap: 6 }}>
      <Button
        label={on ? 'Reminders on' : 'Reminders off'}
        chosen={on}
        act={async () => {
          setError('');
          if (on) {
            change(false);
            return;
          }
          try {
            if (await allow()) {
              change(true);
              return;
            }
          } catch {
            // Fall through to the error message below.
          }
          setError('Notifications are unavailable. Check system settings.');
        }}
      />
      <Text style={styles.small}>
        {error ||
          (environment === 'browser'
            ? 'Browser reminders appear only while this tab is visible.'
            : environment === 'desktop'
              ? 'Local alerts while the browser runs.'
              : 'Optional quiet local alerts. No account needed.')}
      </Text>
    </View>
  );
}
export function Daily({
  hour,
  on,
  change,
}: {
  hour: number;
  on: boolean;
  change: (hour: number, on: boolean) => void;
}) {
  return (
    <View style={{ gap: 10 }}>
      <Text style={styles.tag}>DAILY REMINDER · LOCAL TIME</Text>
      <View style={styles.row}>
        <Button label="Earlier" act={() => change((hour + 23) % 24, on)} />
        <Text style={styles.text}>{String(hour).padStart(2, '0')}:00</Text>
        <Button label="Later" act={() => change((hour + 1) % 24, on)} />
      </View>
      <AlertControl on={on} change={(v) => change(hour, v)} />
    </View>
  );
}
export function Archive({ data, reset }: { data: object; reset: () => void }) {
  const [confirm, set] = useState(false),
    [err, fail] = useState(false);
  const { available } = useTelemetryConsent();
  return (
    <View style={{ gap: 8 }}>
      <Text style={styles.small}>
        History stays on this device. Export includes your settings and local records.
        {available ? ' Anonymous usage statistics are on until you turn them off below.' : ''}
      </Text>
      <TelemetryConsentToggle
        p={{ ink: c.ink, muted: c.muted, accent: c.accent, border: c.edge, surface: c.card }}
      />
      <Button
        label="Export JSON"
        act={() => void exportData(JSON.stringify(data, null, 2)).catch(() => fail(true))}
      />
      {err && <Text style={styles.text}>Could not export. Please try again.</Text>}
      <Button
        label={confirm ? 'Confirm clear history' : 'Clear history'}
        act={() => {
          if (confirm) reset();
          set(!confirm);
        }}
      />
      {confirm && <Button label="Cancel" act={() => set(false)} />}
    </View>
  );
}
export function Page({
  children,
  settings,
  show,
  screen,
  error,
}: {
  children: React.ReactNode;
  settings?: React.ReactNode;
  show?: boolean;
  screen: string;
  error: string;
}) {
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [prefs, set] = useState(false),
    [remind, prompt] = useState(false);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [screen, prefs]);
  useEffect(() => {
    if (environment === 'mobile') return;
    const notify = () => prompt(true);
    window.addEventListener('reminder', notify);
    return () => window.removeEventListener('reminder', notify);
  }, []);
  const open = prefs && show;
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.paper }}>
        <ScrollView
          ref={scroll}
          contentContainerStyle={{
            width: '100%',
            alignSelf: 'center',
            maxWidth: 550,
            gap: 15,
            paddingHorizontal: 18,
            paddingTop: 12,
            paddingBottom: 40,
          }}
        >
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <View style={styles.row}>
              <View
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: c.radius / 2,
                  backgroundColor: c.accent,
                  transform: [{ rotate: '25deg' }],
                }}
              />
              <Text style={{ fontSize: 24, color: c.ink, fontWeight: '700', letterSpacing: -0.7 }}>
                {name}
              </Text>
            </View>
            {show && (
              <View>
                <Button label={open ? 'Back' : 'Settings'} act={() => set(!prefs)} />
              </View>
            )}
          </View>
          {!!error && (
            <Text accessibilityRole="alert" style={styles.text}>
              {error}
            </Text>
          )}
          {remind && (
            <Button
              label="Dismiss reminder"
              hint="Dismiss reminder for your break"
              act={() => prompt(false)}
            />
          )}
          {open ? settings : children}
        </ScrollView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
