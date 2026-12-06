import { useMemo, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { dateKey, groupResultsByArea, visitCounts, visitStatus, type Addendum, type ResultGroup, type TaskResult } from '../../src/domain/index.ts';
import { useRecords } from '../../src/state/AppState';
import { confirmDestructive, errorText } from '../../src/ui/confirm';
import { Button } from '../../src/ui/controls';
import { formatDate, formatTime } from '../../src/ui/format';
import { hapticSuccess } from '../../src/ui/haptics';
import { Banner, EmptyState, SectionLabel } from '../../src/ui/layout';
import { ListScreen } from '../../src/ui/ListScreen';
import { AreaHeader, TaskRow } from '../../src/ui/TaskRow';
import { fonts, space, useSweepTheme } from '../../src/ui/theme';
import { VisitHeader } from '../../src/ui/VisitHeader';

type Item =
  | { readonly kind: 'area'; readonly key: string; readonly group: ResultGroup }
  | { readonly kind: 'task'; readonly key: string; readonly result: TaskResult }
  | { readonly kind: 'addenda'; readonly key: string }
  | { readonly kind: 'addendum'; readonly key: string; readonly entry: Addendum }
  | { readonly kind: 'void'; readonly key: string };

function buildItems(groups: readonly ResultGroup[], addenda: readonly Addendum[]): Item[] {
  const items: Item[] = [];
  for (const g of groups) {
    items.push({ kind: 'area', key: `area-${g.areaName}-${items.length}`, group: g });
    for (const r of g.results) items.push({ kind: 'task', key: `task-${r.taskId}`, result: r });
  }
  if (addenda.length > 0) {
    items.push({ kind: 'addenda', key: 'addenda' });
    for (const a of addenda) items.push({ kind: 'addendum', key: a.id, entry: a });
  }
  return items;
}

function AddendumRow({ entry }: { entry: Addendum }) {
  const { p } = useSweepTheme();
  return (
    <View style={[styles.addendum, { borderLeftColor: p.accent, backgroundColor: p.panel }]}>
      <Text style={[styles.addendumMeta, { color: p.muted }]}>{`${formatDate(dateKey(entry.at), false)}, ${formatTime(entry.at)}`}</Text>
      <Text style={[styles.addendumText, { color: p.ink }]}>{entry.text}</Text>
    </View>
  );
}

export default function VisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits, sites, actions } = useRecords();
  const visit = visits.find((v) => v.id === id);
  const [error, setError] = useState<string | null>(null);
  const groups = useMemo(() => (visit ? groupResultsByArea(visit) : []), [visit]);
  const items = useMemo(() => buildItems(groups, visit?.addenda ?? []), [groups, visit?.addenda]);

  if (!visit) {
    return (
      <ListScreen<Item> data={[]} keyExtractor={(i) => i.key} renderItem={() => <View />}
        empty={<EmptyState icon="broom" title="This visit was removed"><Button label="Back home" icon="home" onPress={() => router.dismissTo('/')} /></EmptyState>} />
    );
  }
  const site = sites.find((s) => s.id === visit.siteId);
  const status = visitStatus(visit, Date.now());
  const editable = status === 'inProgress';

  const select = (r: TaskResult, s: 'done' | 'skipped' | 'issue') => {
    if (s === 'done') {
      actions.setResult(visit.id, r.taskId, r.state === 'done' ? 'pending' : 'done').catch((e: unknown) => setError(errorText(e, 'That could not be saved.')));
      return;
    }
    router.push({ pathname: '/task-result', params: { visitId: visit.id, taskId: r.taskId, state: s } });
  };

  const finish = async () => {
    const c = visitCounts(visit);
    const note = c.pending > 0 ? `${c.pending} ${c.pending === 1 ? 'task is' : 'tasks are'} not marked and will be recorded as not marked. ` : '';
    if (!(await confirmDestructive('Finish this visit?', `${note}Once finished it cannot be edited. You can add an addendum later.`, 'Finish visit'))) return;
    try {
      await actions.finishVisit(visit.id);
      hapticSuccess();
      router.dismissTo('/');
    } catch (e: unknown) {
      setError(errorText(e, 'The visit could not be finished.'));
    }
  };

  const footer = status === 'inProgress' ? <Button label="Finish visit" icon="done" accessibilityLabel="Finish this visit" onPress={() => void finish()} />
    : status === 'unfinished' ? <Button label="Close visit" icon="done" accessibilityLabel="Close this unfinished visit" onPress={() => router.push({ pathname: '/close-visit', params: { id: visit.id } })} />
    : status === 'void' ? undefined
    : <Button label="Add addendum" icon="add" accessibilityLabel="Add an addendum to this visit" onPress={() => router.push({ pathname: '/addendum-form', params: { id: visit.id } })} />;

  const header = (
    <View>
      <VisitHeader visit={visit} site={site} />
      {error ? <Banner tone="error" text={error} onDismiss={() => setError(null)} /> : null}
      {status === 'unfinished' ? <Banner text="This visit was not finished within 24 hours. Close it with the right end time." /> : null}
    </View>
  );

  const voidButton = status === 'void' ? null : (
    <Button kind="danger" label="Void visit" icon="void" accessibilityLabel="Void this visit with a reason" onPress={() => router.push({ pathname: '/void-form', params: { id: visit.id } })} />
  );

  return (
    <ListScreen<Item>
      data={voidButton ? [...items, { kind: 'void' as const, key: 'void' }] : items}
      keyExtractor={(i) => i.key}
      getItemType={(i) => i.kind}
      stickyHeaderIndices={items.flatMap((it, i) => (it.kind === 'area' ? [i] : []))}
      header={header}
      footer={footer}
      renderItem={(item) => {
        if (item.kind === 'area') return <AreaHeader name={item.group.areaName} done={item.group.done} total={item.group.results.length} />;
        if (item.kind === 'task') return <TaskRow result={item.result} editable={editable} onSelect={(s) => select(item.result, s)} />;
        if (item.kind === 'addendum') return <AddendumRow entry={item.entry} />;
        if (item.kind === 'void') return <View style={styles.void}>{voidButton}</View>;
        return <SectionLabel icon="note">Addenda</SectionLabel>;
      }}
    />
  );
}

const styles = StyleSheet.create({
  addendum: { borderLeftWidth: 4, borderRadius: 8, padding: space.m, marginBottom: space.s },
  addendumMeta: { fontFamily: fonts.body, fontSize: 13, marginBottom: space.xs },
  addendumText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22 },
  void: { marginTop: space.xl },
});
