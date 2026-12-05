import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { elapsedSeconds, formatClock, formatQuoteLabel, type Quote, type TimerState } from '../domain/index.ts';
import { RADIUS, space, tabular, useCabTheme } from './theme';
import { useNow } from './useNow';

/** Shown on Home while a visit timer is running. Tapping it opens the job the timer belongs to. */
export function TimerBanner({ timer, quote }: { timer: TimerState; quote: Quote | undefined }) {
  const { p } = useCabTheme();
  const now = useNow(true);
  const clock = formatClock(elapsedSeconds(timer.startedAt, now));
  const where = quote ? formatQuoteLabel(quote.number) : 'a removed job';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Visit timer running on ${where}, ${clock}. Opens the job.`}
      disabled={!quote}
      onPress={() => quote && router.push(`/quote/${quote.id}`)}
      style={[styles.banner, { backgroundColor: p.well, borderStartColor: p.accent }]}
    >
      <Icon name="timer" size={22} color={p.accent} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: p.ink }]}>{`Visit timer · ${where}`}</Text>
      </View>
      <Text style={[styles.clock, tabular, { color: p.ink }]}>{clock}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: { minHeight: 56, borderStartWidth: 4, borderRadius: RADIUS.chip, paddingHorizontal: space.m, flexDirection: 'row', alignItems: 'center', gap: space.s, marginBottom: space.l },
  text: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600' },
  clock: { fontSize: 20, fontWeight: '600' },
});
