import { useCallback, useState } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { loadSessions } from '../src/data/repository';
import { dateKey, type Session } from '../src/domain/index.ts';
import { useApp } from '../src/state/AppState';
import { shareDaySheet } from '../src/services/report';
import { Banner, Button, EmptyState } from '../src/ui/components';
import { DateField } from '../src/ui/fields';
import { SessionRow } from '../src/ui/SessionRow';
import { space, useUnitTheme } from '../src/ui/theme';
import { useGuard } from '../src/ui/useGuard';

const PAGE = 200;

export default function Sessions() {
  const { p } = useUnitTheme();
  const insets = useSafeAreaInsets();
  const { today } = useApp();
  const [limit, setLimit] = useState(PAGE);
  const [sessions, setSessions] = useState<readonly Session[]>([]);
  const [date, setDate] = useState<string | null>(today);
  const [note, setNote] = useState<string | null>(null);
  const { busy, error, setError, run } = useGuard();

  useFocusEffect(useCallback(() => {
    let live = true;
    loadSessions(limit).then((s) => { if (live) setSessions(s); }).catch((e: unknown) => setError(e instanceof Error ? e.message : 'Sessions could not be loaded.'));
    return () => { live = false; };
  }, [limit, setError]));

  const share = () => void run(async () => {
    const day = date ?? dateKey(new Date());
    const n = await shareDaySheet(day);
    setNote(`Day sheet for ${day} has ${n} ${n === 1 ? 'session' : 'sessions'}.`);
  });

  const header = (
    <View>
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {note ? <Banner text={note} onDismiss={() => setNote(null)} /> : null}
      <DateField label="Day sheet date" value={date} onChange={setDate} />
      <Button icon="share" label="Day sheet" accessibilityLabel="Share the day sheet as a PDF" onPress={share} disabled={busy} />
    </View>
  );
  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <FlashList
        data={sessions}
        keyExtractor={(s) => s.id}
        renderItem={({ item }) => <SessionRow session={item} onPress={() => router.push({ pathname: '/session/[id]', params: { id: item.id } })} />}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState icon="history" title="No sessions yet" />}
        ListFooterComponent={sessions.length >= limit ? <Button kind="quiet" icon="history" label="Show more" accessibilityLabel="Show older sessions" onPress={() => setLimit((l) => l + PAGE)} /> : null}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: space.l, paddingBottom: insets.bottom + space.xl }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
