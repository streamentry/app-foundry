import { useCallback, useState } from 'react';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { chooseTie, discardSession, logSession } from '../../src/data/repository';
import { formatSessionLabel, logBlockers, type Segment } from '../../src/domain/index.ts';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, Screen } from '../../src/ui/components';
import { confirm } from '../../src/ui/confirm';
import { Dial } from '../../src/ui/Dial';
import { count, plural } from '../../src/ui/format';
import { hapticSuccess } from '../../src/ui/haptics';
import { Legend } from '../../src/ui/Legend';
import { SegmentList } from '../../src/ui/session/SegmentList';
import { TieChooser } from '../../src/ui/session/TieChooser';
import { SessionChip } from '../../src/ui/status';
import { space, useUnitTheme } from '../../src/ui/theme';
import { UnitsPanel } from '../../src/ui/UnitsPanel';
import { useGuard } from '../../src/ui/useGuard';
import { useSession } from '../../src/ui/useSession';
import { useTimerModel } from '../../src/ui/useTimerModel';

export default function SessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { p } = useUnitTheme();
  const { refresh } = useApp();
  const { session, loaded, error: loadError, reload } = useSession(id);
  const model = useTimerModel(session, 0);
  const { busy, error, setError, run } = useGuard();
  const [localPicks, setLocalPicks] = useState<readonly string[] | null>(null);
  useFocusEffect(useCallback(() => { setLocalPicks(null); }, []));

  if (!loaded) return <Screen><Body muted>Opening the session.</Body></Screen>;
  if (!session) return <Screen><Banner tone="error" text={loadError ?? 'This session is no longer in your records.'} /></Screen>;

  const finished = session.status === 'finished';
  const blockers = finished ? logBlockers(session) : [];
  const picks = localPicks ?? session.tiePicks;
  const tie = model.units.tie;

  const log = () => void run(async () => {
    if (!(await confirm(`Log ${formatSessionLabel(session.number)}?`, 'A logged session is read-only. To correct it later you make an amended copy.', 'Log', false))) return;
    await logSession(session.id);
    hapticSuccess();
    await refresh();
    setLocalPicks(null);
    await reload();
  });
  const discard = () => void run(async () => {
    if (!(await confirm('Discard this session?', `${formatSessionLabel(session.number)} and its minutes will be removed. The number is not reused.`, 'Discard'))) return;
    await discardSession(session.id);
    await refresh();
    router.back();
  });
  const pickTie = (next: string[]) => {
    setLocalPicks(next);
    if (!tie || (next.length !== tie.slots && next.length !== 0)) return;
    void run(async () => {
      try {
        await chooseTie(session.id, next);
        await reload();
      } finally {
        setLocalPicks(null);
      }
    });
  };
  const edit = (s: Segment) => router.push({ pathname: '/segment-form', params: { sessionId: session.id, segmentId: s.id } });

  const footer = finished ? (
    <Button icon="done" label="Log session" accessibilityLabel="Log this session and make it read-only" onPress={log} disabled={busy || blockers.length > 0} />
  ) : session.status === 'logged' ? (
    <Button icon="edit" label="Amend" accessibilityLabel="Make an amended copy with a reason" onPress={() => router.push({ pathname: '/amend-form', params: { id: session.id } })} disabled={busy} />
  ) : undefined;

  return (
    <Screen footer={footer}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text accessibilityRole="header" style={[styles.title, { color: p.ink }]}>{`${formatSessionLabel(session.number)}  ${session.clientCode}`}</Text>
          <Text style={[styles.sub, { color: p.muted }]}>{session.date}</Text>
        </View>
        <SessionChip status={session.status} />
      </View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {session.amendedFromId ? <Banner text={`Amended copy. Reason: ${session.amendReason}`} /> : null}
      {session.status === 'running' || session.status === 'paused' ? <Banner text="In progress. Use Today to time it or finish it." /> : null}
      {blockers.map((b) => <Banner key={b} tone="error" text={b} />)}
      <Dial
        state={model.dial} tintOf={model.tintOfSegment} size={180} minutes={model.units.timedMinutes} units={model.units.totalUnits}
        minutesText={count(model.units.timedMinutes)} unitsText={plural(model.units.totalUnits, 'unit', 'units')} figuresOutside={false}
        label={`${model.units.timedMinutes} timed minutes, ${model.units.totalUnits} units`} pulseKey={0}
      />
      <Legend lines={model.units.lines} tintOfCode={model.tintOfCode} />
      {tie ? <TieChooser tie={tie} picks={picks} disabled={busy || !finished} onChange={pickTie} /> : null}
      <UnitsPanel units={model.units} tintOfCode={model.tintOfCode} />
      <SegmentList segments={session.segments} canEdit={finished} onEdit={edit} />
      {session.status !== 'logged' ? <Button kind="danger" icon="delete" label="Discard" accessibilityLabel="Discard this session" onPress={discard} disabled={busy} /> : <Body muted>Logged sessions are read-only.</Body>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.m },
  headText: { flex: 1 },
  title: { fontSize: 24, fontWeight: '700' },
  sub: { fontSize: 15 },
});
