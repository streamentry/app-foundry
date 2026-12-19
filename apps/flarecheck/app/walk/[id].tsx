import { useEffect, useRef } from 'react';
import { Alert, Platform, StyleSheet, Text, ToastAndroid, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { review } from '../../src/review';
import { deleteDraft, finishInspection } from '../../src/data/repository';
import { carriedForward, describeProgress } from '../../src/domain/inspection.ts';
import { useRecords } from '../../src/state/AppState';
import { useWalk, type WalkRow } from '../../src/state/useWalk';
import { Banner, Body, Button, HeaderLink } from '../../src/ui/components';
import { hapticSuccess } from '../../src/ui/haptics';
import { ResultRow } from '../../src/ui/ResultRow';
import { fonts, space, tabular, useFlareTheme } from '../../src/ui/theme';
import { useKeyboardVisible } from '../../src/ui/useKeyboardVisible';
import { KeyboardFill } from '../../src/ui/KeyboardFill';

function ProgressBar({ answered, total }: { answered: number; total: number }) {
  const { p } = useFlareTheme();
  return (
    <View style={styles.progress}>
      <Text accessibilityLiveRegion="polite" style={[styles.progressText, tabular, { color: p.ink }]}>{describeProgress({ answered, total })}</Text>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.bar, { backgroundColor: p.well }]}>
        <View style={{ flex: answered, backgroundColor: p.accent }} />
        <View style={{ flex: Math.max(0, total - answered) }} />
      </View>
    </View>
  );
}

export default function Walk() {
  const { p } = useFlareTheme();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sites, openDeficiencies, today, refresh } = useRecords();
  const walk = useWalk(id);
  const leaving = useRef(false);
  const { inspection, summary } = walk;

  useEffect(() => () => {
    void refresh();
    if (Platform.OS === 'android' && !leaving.current) ToastAndroid.show('Draft saved', ToastAndroid.SHORT);
  }, [refresh]);

  useEffect(() => {
    if (inspection?.status === 'finished') router.replace({ pathname: '/report/[id]', params: { id: inspection.id } });
  }, [inspection]);

  const resumed = useRef(false);
  useEffect(() => {
    if (!inspection || resumed.current) return;
    resumed.current = true;
    if (walk.results.length > 0) walk.scrollTo(null, false);
  }, [inspection, walk]);

  if (walk.missing) {
    return <View style={[styles.fill, { backgroundColor: p.canvas, padding: 20 }]}><Body>This inspection is no longer in your records.</Body><Button kind="quiet" label="Back to home" onPress={() => router.dismissAll()} /></View>;
  }
  if (!inspection || !summary) {
    return <View style={[styles.fill, { backgroundColor: p.canvas, padding: 20 }]}>{walk.error ? <Banner tone="error" text={walk.error} /> : null}</View>;
  }

  const site = sites.find((s) => s.id === inspection.siteId);

  const finish = async () => {
    try {
      await walk.flush();
      await finishInspection(inspection.id, today);
      review.completed();
      leaving.current = true;
      hapticSuccess();
      await refresh();
      router.replace({ pathname: '/report/[id]', params: { id: inspection.id, done: '1' } });
    } catch (e: unknown) {
      walk.setError(e instanceof Error ? e.message : 'The inspection could not be finished.');
    }
  };

  const confirmFinish = () => {
    if (summary.notChecked === 0) { void finish(); return; }
    Alert.alert(
      `Finish with ${summary.notChecked} item${summary.notChecked === 1 ? '' : 's'} not checked?`,
      'Unanswered items are marked "Not checked" in the report. A finished inspection cannot be changed.',
      [{ text: 'Keep walking', style: 'cancel' }, { text: 'Finish', onPress: () => void finish() }],
    );
  };

  const removeDraft = () => Alert.alert(
    'Delete this draft?',
    `The ${summary.answered} answers recorded so far will be deleted. This cannot be undone.`,
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete draft', style: 'destructive', onPress: () => void (async () => {
          try {
            await walk.flush();
            await deleteDraft(inspection.id);
            leaving.current = true;
            await refresh();
            router.back();
          } catch (e: unknown) {
            walk.setError(e instanceof Error ? e.message : 'The draft could not be deleted.');
          }
        })(),
      },
    ],
  );

  const renderRow = ({ item }: { item: WalkRow }) => {
    if (item.t === 'section') {
      return <Text accessibilityRole="header" style={[styles.section, { color: p.ink, borderBottomColor: p.ink }]}>{item.title.toUpperCase()}</Text>;
    }
    return (
      <ResultRow
        item={item.item}
        result={walk.byKey.get(item.item.key)}
        carried={carriedForward(openDeficiencies, inspection.siteId, item.item)}
        onAnswer={walk.answer}
        onSeverity={walk.setSeverity}
        onNote={walk.setNote}
      />
    );
  };

  return (
    <KeyboardFill style={[styles.fill, { backgroundColor: p.canvas }]}>
      <Stack.Screen options={{ title: site?.name ?? 'Inspection', headerRight: () => <HeaderLink label="Delete draft" onPress={removeDraft} /> }} />
      <ProgressBar answered={summary.answered} total={summary.total} />
      {walk.error ? <View style={styles.banner}><Banner tone="error" text={walk.error} onDismiss={() => walk.setError(null)} /></View> : null}
      <FlashList
        ref={walk.listRef}
        data={walk.rows}
        renderItem={renderRow}
        keyExtractor={(r) => r.key}
        getItemType={(r) => r.t}
        extraData={walk.results}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: space.l }}
      />
      {/* In the layout flow (not absolute) so the keyboard pushes it up instead of covering it. */}
      <View style={[styles.footer, { paddingBottom: (keyboardVisible ? 0 : insets.bottom) + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
        <Button label="Finish walk" hint="Finishes the walk and makes the report" onPress={confirmFinish} />
      </View>
    </KeyboardFill>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  progress: { paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.m },
  progressText: { fontFamily: fonts.display, fontSize: 18, fontWeight: '700', letterSpacing: 0.6, marginBottom: space.s },
  bar: { height: 8, borderRadius: 2, flexDirection: 'row', overflow: 'hidden' },
  banner: { paddingHorizontal: 20 },
  section: { fontFamily: fonts.display, fontSize: 18, fontWeight: '700', letterSpacing: 1.6, borderBottomWidth: 2, marginTop: space.xl, paddingBottom: space.xs, marginBottom: space.s },
  footer: { paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
