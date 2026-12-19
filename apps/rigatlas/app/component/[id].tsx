import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Icon } from '@foundry/icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COMPONENT_CODES, COMPONENT_LABELS, formatMoney, formatWhole, gridRef, PERFORMER_LABELS, type ServiceEntry } from '../../src/domain/rig';
import { currentMeters, describePlan, DIMENSION_LABELS, sortEntries, summarizeComponent, type ComponentSummary, type DueLine } from '../../src/domain/due';
import { usedFraction } from '../../src/domain/progress';
import { spokenText } from '../../src/domain/spoken';
import { useRecords } from '../../src/state/AppState';
import { AtlasHeader, Body, Button, EmptyState, IconButton, ListScreen, RouteShield, Screen, SectionLabel, StatusSign } from '../../src/ui/components';
import { COMPONENT_ICON, fonts, MIN_TARGET, space, statusColor, useAtlasTheme } from '../../src/ui/theme';

function entryLabel(e: ServiceEntry, unit: string): string {
  const parts = [`${PERFORMER_LABELS[e.performer]} service on ${e.date}`];
  if (e.shop) parts.push(`at ${e.shop}`);
  if (e.odometer !== null) parts.push(`odometer ${formatWhole(e.odometer)} ${unit}`);
  if (e.hours !== null) parts.push(`${formatWhole(e.hours)} hours`);
  if (e.costMinor !== null) parts.push(`cost ${formatMoney(e.costMinor)}`);
  return parts.join(', ');
}

export default function ComponentDetail() {
  const { p } = useAtlasTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { rigs, components, entries, readings, today } = useRecords();
  const component = components.find((c) => c.id === id);
  const rig = component ? rigs.find((r) => r.id === component.rigId) : undefined;

  if (!component || !rig) {
    return (
      <Screen>
        <Body>This component is no longer in your records.</Body>
        <Button kind="quiet" icon="chevronLeft" label="Back" accessibilityLabel="Back to the atlas" onPress={() => router.back()} />
      </Screen>
    );
  }

  // Computed directly (not from the selected rig's summaries) so this screen works for any rig.
  const own = components.filter((c) => c.rigId === rig.id);
  const summary = summarizeComponent(rig, component, entries, currentMeters(rig, readings, own, entries), today);
  const ref = gridRef(own.findIndex((c) => c.id === component.id));
  const history = sortEntries(entries.filter((e) => e.componentId === component.id));
  const spent = history.reduce((sum, e) => sum + (e.costMinor ?? 0), 0);

  const header = (
    <>
      <Stack.Screen options={{
        headerRight: () => <IconButton icon="edit" label={`Edit ${component.name}`}
          onPress={() => router.push({ pathname: '/component-form', params: { id: component.id } })} />,
      }} />
      <AtlasHeader
        kicker={`GRID ${ref} · ${COMPONENT_LABELS[component.kind].toUpperCase()} · ${rig.name.toUpperCase()}`}
        icon={COMPONENT_ICON[component.kind]}
        title={component.name}
        note={component.notes || undefined}
        right={<RouteShield code={COMPONENT_CODES[component.kind]} size={52} />}
      />
      <DuePanel summary={summary} hasReadings={readings.some((r) => r.rigId === rig.id)} />

      <View style={[styles.plan, { borderColor: p.grid }]}>
        <View style={styles.inline}>
          <Icon name="calendar" size={14} color={p.muted} weight="semibold" />
          <Text style={[styles.planLabel, { color: p.muted }]}>YOUR SCHEDULE</Text>
        </View>
        <Text style={[styles.planText, { color: p.ink }]}>{describePlan(component, rig.distanceUnit)}</Text>
        <Text style={[styles.planRef, { color: p.muted }]}>
          {component.manualRef ? `Source: ${component.manualRef}` : 'No manual reference recorded'}
        </Text>
      </View>

      <SectionLabel>{`Service log · ${history.length}`}</SectionLabel>
      {history.length === 0 ? <EmptyState icon="wrench" title="No services yet." /> : null}
    </>
  );

  return (
    <ListScreen
      header={header}
      data={history}
      keyExtractor={(e) => e.id}
      footer={<Button icon="addCircle" label="Log service" accessibilityLabel="Log a service" onPress={() => router.push({ pathname: '/service-form', params: { componentId: component.id } })} />}
      after={spent > 0 ? <Text style={[styles.total, { color: p.muted }]}>Recorded spend: {formatMoney(spent)}</Text> : null}
      renderItem={(e) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={spokenText(entryLabel(e, rig.distanceUnit))}
          accessibilityHint="Edit this service"
          onPress={() => router.push({ pathname: '/service-form', params: { componentId: component.id, id: e.id } })}
          style={({ pressed }) => [styles.entry, { borderColor: p.rule, backgroundColor: pressed ? p.statusTint : p.paper }]}
        >
          <View style={styles.entryTop}>
            <Text style={[styles.entryDate, { color: p.ink }]}>{e.date}</Text>
            <Text style={[styles.entryWho, { color: p.accent }]}>{PERFORMER_LABELS[e.performer].toUpperCase()}{e.shop ? ` · ${e.shop}` : ''}</Text>
          </View>
          <View style={styles.entryRow}>
          <Text style={[styles.entryMeters, { color: p.ink, flex: 1 }]}>
            {[e.odometer !== null ? `${formatWhole(e.odometer)} ${rig.distanceUnit}` : null, e.hours !== null ? `${formatWhole(e.hours)} hrs` : null, e.costMinor !== null ? formatMoney(e.costMinor) : null]
              .filter(Boolean).join('   ·   ') || 'No readings or cost'}
          </Text>
          <Icon name="chevronRight" size={18} color={p.muted} weight="semibold" />
          </View>
          {e.manualRef ? <Text style={[styles.entryNote, { color: p.muted }]}>Ref: {e.manualRef}</Text> : null}
          {e.note ? <Text style={[styles.entryNote, { color: p.muted }]}>{e.note}</Text> : null}
        </Pressable>
      )}
    />
  );
}

function DuePanel({ summary, hasReadings }: { summary: ComponentSummary; hasReadings: boolean }) {
  const { p } = useAtlasTheme();
  const c = statusColor(p, summary.status);
  return (
    <View style={[styles.due, { borderColor: c, backgroundColor: p.paper }]}>
      <View style={styles.dueTop}>
        <View style={[styles.inline, { flexShrink: 1 }]}>
          <Icon name="soon" size={16} color={p.muted} weight="semibold" />
          <Text style={[styles.dueLabel, { color: p.muted }]}>NEXT DUE</Text>
        </View>
        <StatusSign status={summary.status} />
      </View>
      {summary.lines.length === 0 ? <Body muted>No interval set.</Body> : null}
      {summary.lines.map((l) => (
        <View key={l.dimension} style={[styles.dueLine, { borderTopColor: p.grid }]} accessible
          accessibilityLabel={spokenText(`${DIMENSION_LABELS[l.dimension]}: ${l.text}${summary.trigger === l ? '. Comes due first.' : ''}`)}>
          <View style={styles.inline}>
            <Text style={[styles.dim, { color: p.muted }]}>{DIMENSION_LABELS[l.dimension].toUpperCase()}</Text>
            {summary.trigger === l ? <Icon name="pin" size={13} color={p.muted} weight="bold" /> : null}
            {summary.trigger === l ? <Text style={[styles.dim, { color: p.muted }]}>FIRST</Text> : null}
          </View>
          <Text style={[styles.dueText, { color: statusColor(p, l.status) }]}>{l.text}</Text>
          <UsageBar line={l} />
        </View>
      ))}
      {!hasReadings && summary.lines.some((l) => l.dimension !== 'time') ? (
        <Text style={[styles.hint, { color: p.muted }]}>Update meters on the atlas page.</Text>
      ) : null}
    </View>
  );
}

function UsageBar({ line }: { line: DueLine }) {
  const { p } = useAtlasTheme();
  const used = usedFraction(line);
  if (used === null) return null;
  return (
    <View style={[styles.track, { backgroundColor: p.grid }]}
      importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={[styles.fill, { width: `${Math.round(used * 100)}%`, backgroundColor: statusColor(p, line.status) }]}
        importantForAccessibility="no-hide-descendants" accessibilityElementsHidden />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 6, borderRadius: 0, marginTop: space.xs, overflow: 'hidden' },
  fill: { height: '100%' },
  due: { borderWidth: 2, borderRadius: 10, padding: space.l },
  dueTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.s, marginBottom: space.s },
  dueLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2, flexShrink: 1 },
  dueLine: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: space.s },
  dim: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1 },
  dueText: { fontFamily: fonts.mono, fontSize: 17, fontWeight: '700', marginTop: 2 },
  inline: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  hint: { fontFamily: fonts.body, fontSize: 13, marginTop: space.s },
  plan: { borderWidth: 1, borderStyle: 'dashed', padding: space.m, marginTop: space.l },
  planLabel: { fontFamily: fonts.mono, fontSize: 11, letterSpacing: 1.2 },
  planText: { fontFamily: fonts.body, fontSize: 16, fontWeight: '600', marginTop: 2 },
  planRef: { fontFamily: fonts.body, fontSize: 14, marginTop: 2 },
  entry: { borderWidth: 1, borderRadius: 2, padding: space.m, marginBottom: -1, minHeight: MIN_TARGET + 16 },
  entryTop: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.s },
  entryDate: { fontFamily: fonts.mono, fontSize: 16, fontWeight: '700' },
  entryWho: { fontFamily: fonts.display, fontSize: 13, fontWeight: '700', letterSpacing: 1, flexShrink: 1 },
  entryMeters: { fontFamily: fonts.mono, fontSize: 15, marginTop: space.xs },
  entryNote: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, marginTop: 2 },
  total: { fontFamily: fonts.mono, fontSize: 14, marginTop: space.m },
});
