import { useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { elapsedSeconds, formatClock, formatQuoteLabel, type Quote, type TimerState } from '../../domain/index.ts';
import { Banner, Button, SectionLabel } from '../components';
import { hapticSelection } from '../haptics';
import { space, tabular, useCabTheme } from '../theme';
import { useNow } from '../useNow';

export interface TimerSectionProps {
  readonly quote: Quote;
  readonly timer: TimerState | null;
  readonly otherQuote: Quote | undefined;
  readonly onStart: () => Promise<void>;
}

/** Start and stop a visit. Stopping asks for the minutes before a labor line is added. No background tracking. */
export function TimerSection({ quote, timer, otherQuote, onStart }: TimerSectionProps) {
  const { p } = useCabTheme();
  const mine = timer?.quoteId === quote.id;
  const now = useNow(mine);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setError(null);
    try {
      hapticSelection();
      await onStart();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'The timer could not start.');
    }
  };

  return (
    <View>
      <SectionLabel icon="timer">Visit timer</SectionLabel>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {timer && !mine ? (
        <Banner text={`The timer is running on ${otherQuote ? formatQuoteLabel(otherQuote.number) : 'another job'}. Stop it there first.`} />
      ) : null}
      {mine && timer ? (
        <View>
          <Text accessibilityRole="timer" style={[styles.clock, tabular, { color: p.ink }]}>{formatClock(elapsedSeconds(timer.startedAt, now))}</Text>
          <Button kind="quiet" icon="stop" label="Stop visit" accessibilityLabel="Stop the visit timer and add its time" onPress={() => router.push({ pathname: '/timer-confirm', params: { quoteId: quote.id } })} />
        </View>
      ) : null}
      {!timer ? <Button kind="quiet" icon="play" label="Start visit" accessibilityLabel="Start the visit timer" onPress={() => void start()} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { fontSize: 34, fontWeight: '600', paddingVertical: space.s },
});
