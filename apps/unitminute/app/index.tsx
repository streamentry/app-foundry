import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from 'expo-router';
import { AccessibilityInfo, ActivityIndicator, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { demoRoute } from '../src/demo';
import { DEMO_SESSION_ID } from '../src/demoData.ts';
import { beginSegment, finishSession, pauseSession } from '../src/data/repository';
import {
  announceFinished, announcePaused, announceStart, cleanClientCode, daySummary, isStale, sessionUnits, type ServiceLabel, type Session,
} from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { Banner, Body, Button, EmptyState, IconButton, Screen, SectionLabel } from '../src/ui/components';
import { ClientCodePicker } from '../src/ui/ClientCodePicker';
import { DaySummary } from '../src/ui/DaySummary';
import { ErrorRecovery } from '../src/ui/ErrorRecovery';
import { FirstRun } from '../src/ui/FirstRun';
import { SessionRow } from '../src/ui/SessionRow';
import { ServiceRail } from '../src/ui/ServiceRail';
import { SessionChip } from '../src/ui/status';
import { TodayControls } from '../src/ui/TodayControls';
import { TodayDial } from '../src/ui/TodayDial';
import { space, useUnitTheme } from '../src/ui/theme';
import { useGuard } from '../src/ui/useGuard';
import { useTimerModel } from '../src/ui/useTimerModel';

export default function Today() {
  const app = useApp();
  const { p } = useUnitTheme();
  if (app.loading) {
    return <View style={[styles.center, { backgroundColor: p.canvas }]}><ActivityIndicator accessibilityLabel="Opening your records" color={p.accent} /></View>;
  }
  if (app.error) return <Screen><ErrorRecovery message={app.error} onReset={app.refresh} /></Screen>;
  if (!app.home.settings.setupDone) return <Screen><FirstRun onDone={app.refresh} /></Screen>;
  return <TodayScreen />;
}

function TodayScreen() {
  const { home, today, refresh } = useApp();
  const { p } = useUnitTheme();
  const insets = useSafeAreaInsets();
  const { active, labels } = home;
  const { busy, error, setError, run } = useGuard();
  const [code, setCode] = useState(home.recentCodes[0] ?? '');
  const [lastId, setLastId] = useState<string | null>(null);
  const model = useTimerModel(active, Date.now());
  const timedLabels = useMemo(() => labels.filter((l) => l.timed), [labels]);
  const fallback = useMemo((): ServiceLabel | null => {
    const lastActive = active ? [...active.segments].reverse().find((s) => s.timed) : undefined;
    return labels.find((l) => l.id === lastId) ?? labels.find((l) => l.timed && l.code === lastActive?.code) ?? timedLabels[0] ?? null;
  }, [labels, lastId, active, timedLabels]);
  const clientCode = active?.clientCode ?? code;
  const running = active?.status === 'running' ? active.segments.find((s) => s.stoppedAt === null) : undefined;
  const added = active ? active.segments.filter((s) => !s.timed).map((s) => s.code) : [];
  const summary = useMemo(() => daySummary(home.today, Date.now()), [home.today]);
  const routed = useRef(false);

  useEffect(() => {
    if (routed.current) return;
    routed.current = true;
    const route = demoRoute();
    if (route === 'session') router.push({ pathname: '/session/[id]', params: { id: DEMO_SESSION_ID } });
    if (route === 'claims') router.push('/claims');
  }, []);

  const pick = (label: ServiceLabel) => void run(async () => {
    await beginSegment({ clientCode: active ? active.clientCode : cleanClientCode(code), label, today });
    if (label.timed) setLastId(label.id);
    await refresh();
    AccessibilityInfo.announceForAccessibility(announceStart(label.code, label.timed));
  });
  const announceDone = (done: Session) => {
    const u = sessionUnits(done, Date.now());
    AccessibilityInfo.announceForAccessibility(announceFinished(u.timedMinutes, u.totalUnits));
  };
  const finish = () => void run(async () => {
    if (!active) return;
    const done = await finishSession(active.id);
    await refresh();
    announceDone(done);
    router.push({ pathname: '/session/[id]', params: { id: done.id } });
  });
  const pause = () => void run(async () => {
    if (!active) return;
    await pauseSession(active.id);
    await refresh();
    AccessibilityInfo.announceForAccessibility(announcePaused());
  });
  const review = () => void run(async () => {
    if (!active) return;
    const done = await finishSession(active.id);
    await refresh();
    announceDone(done);
    router.push({ pathname: '/session/[id]', params: { id: active.id } });
  });

  const header = (
    <View style={[styles.titleRow, { paddingTop: Platform.OS === 'android' ? insets.top : 0 }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>Today</Text>
      <IconButton icon="history" label="Sessions" onPress={() => router.push('/sessions')} />
      <IconButton icon="document" label="Claims" onPress={() => router.push('/claims')} />
      <IconButton icon="settings" label="Settings" onPress={() => router.push('/settings')} />
    </View>
  );

  return (
    <Screen>
      {header}
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {active && isStale(active, Date.now()) ? (
        <Banner tone="error" text="This timer has run for over 12 hours. Check the minutes before logging." />
      ) : null}
      {active && isStale(active, Date.now()) ? <Button kind="quiet" icon="edit" label="Review time" accessibilityLabel="Stop the timer and review the minutes" onPress={review} disabled={busy} /> : null}
      {active ? (
        <View style={styles.sessionRow}>
          <Text style={[styles.code, { color: p.ink }]}>{active.clientCode}</Text>
          <SessionChip status={active.status} />
        </View>
      ) : (
        <ClientCodePicker value={code} recent={home.recentCodes} onChange={setCode} />
      )}
      <TodayDial session={active} />
      {labels.length === 0 ? (
        <EmptyState icon="timer" title="No services yet">
          <Button icon="add" label="Add service" accessibilityLabel="Add a service label" onPress={() => router.push('/label-form')} />
        </EmptyState>
      ) : (
        <ServiceRail
          labels={labels} runningCode={running?.code ?? null} addedCodes={added} disabled={busy || (!active && !clientCode.trim())}
          tintOfCode={model.tintOfCode} onPick={pick}
        />
      )}
      <TodayControls
        session={active} fallback={fallback} canStart={Boolean(clientCode.trim())} busy={busy}
        onStart={() => { if (fallback) pick(fallback); }} onPause={pause} onFinish={finish}
      />
      {!active && !clientCode.trim() && labels.length > 0 ? <Body muted>Enter a client code to start.</Body> : null}
      {!active && home.today.length > 0 ? (
        <View>
          <DaySummary summary={summary} />
          <SectionLabel icon="history">Earlier today</SectionLabel>
          {home.today.map((s) => <SessionRow key={s.id} session={s} onPress={() => router.push({ pathname: '/session/[id]', params: { id: s.id } })} />)}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.m },
  title: { flex: 1, fontSize: 30, fontWeight: '700' },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.s },
  code: { fontSize: 22, fontWeight: '700' },
});
