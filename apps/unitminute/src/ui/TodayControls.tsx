import { StyleSheet, View } from 'react-native';
import type { ServiceLabel, Session } from '../domain/index.ts';
import { Button } from './components';
import { PauseButton } from './PauseButton';
import { space } from './theme';

export interface TodayControlsProps {
  readonly session: Session | null;
  readonly fallback: ServiceLabel | null;
  readonly canStart: boolean;
  readonly busy: boolean;
  readonly onStart: () => void;
  readonly onPause: () => void;
  readonly onFinish: () => void;
}

/** Start when idle; Pause and Finish while running; Resume and Finish while paused. */
export function TodayControls({ session, fallback, canStart, busy, onStart, onPause, onFinish }: TodayControlsProps) {
  if (!session) {
    return (
      <Button
        icon="play" label="Start" accessibilityLabel={fallback ? `Start timing ${fallback.code}` : 'Start timing'}
        onPress={onStart} disabled={busy || !canStart || !fallback}
      />
    );
  }
  const hasTime = session.segments.length > 0;
  return (
    <View style={styles.row}>
      {session.status === 'running' ? (
        <PauseButton onPress={onPause} disabled={busy} />
      ) : (
        <View style={styles.cell}>
          <Button icon="play" label="Resume" accessibilityLabel="Resume timing the last service" onPress={onStart} disabled={busy || !fallback} />
        </View>
      )}
      <View style={styles.cell}>
        <Button
          kind={session.status === 'running' ? 'primary' : 'quiet'} icon="stop" label="Finish"
          accessibilityLabel="Finish the session and confirm minutes" onPress={onFinish} disabled={busy || !hasTime}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.m, alignItems: 'stretch', marginTop: space.s },
  cell: { flex: 1 },
});
