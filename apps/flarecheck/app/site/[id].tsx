import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View, Pressable } from 'react-native';
import { countItems } from '../../src/domain/checklist.ts';
import { describeDeficiencyAge, describeProgress, isOpen, sortDeficiencies } from '../../src/domain/inspection.ts';
import { describeDue } from '../../src/domain/site.ts';
import { useRecords } from '../../src/state/AppState';
import { Body, Button, HeaderLink, Screen, SectionLabel, Title } from '../../src/ui/components';
import { DeficiencyRow } from '../../src/ui/Rows';
import { DueTag } from '../../src/ui/Tags';
import { MIN_TARGET, RADIUS, space, tabular, useFlareTheme } from '../../src/ui/theme';

export default function SiteDetail() {
  const { p } = useFlareTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { summaries, inspections, deficiencies, templates, draftCounts } = useRecords();
  const summary = summaries.find((s) => s.site.id === id);

  if (!summary) {
    return (
      <Screen>
        <Body>This site is no longer in your records.</Body>
        <Button kind="quiet" label="Back to home" onPress={() => router.dismissAll()} />
      </Screen>
    );
  }

  const { site, due, draft } = summary;
  const own = deficiencies.filter((d) => d.siteId === site.id);
  const open = sortDeficiencies(own.filter(isOpen));
  const corrected = own.filter((d) => !isOpen(d)).sort((a, b) => (b.correctedOn ?? '').localeCompare(a.correctedOn ?? ''));
  const finished = inspections.filter((i) => i.siteId === site.id && i.status === 'finished');
  const draftTotal = draft ? templates.find((t) => t.name === draft.templateName) : undefined;

  return (
    <Screen footer={<Button label="Start inspection" onPress={() => router.push({ pathname: '/new-inspection', params: { siteId: site.id } })} />}>
      <Stack.Screen options={{
        title: '',
        headerRight: () => <HeaderLink label="Edit" accessibilityLabel={`Edit ${site.name}`} onPress={() => router.push({ pathname: '/site-form', params: { id: site.id } })} />,
      }} />
      <Title kicker={site.address || 'No address entered'} title={site.name} />
      <View style={[styles.panel, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <DueTag status={due.status} />
        <Text style={[styles.line, tabular, { color: p.ink }]}>{describeDue(due)}</Text>
        <Text style={[styles.muted, { color: p.muted }]}>Every {site.intervalMonths} month{site.intervalMonths === 1 ? '' : 's'}{site.contact ? ` · Contact: ${site.contact}` : ''}</Text>
        {site.notes ? <Text style={[styles.muted, { color: p.muted }]}>{site.notes}</Text> : null}
      </View>

      {draft ? (
        <>
          <SectionLabel>In progress</SectionLabel>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Resume the draft from ${draft.date}. ${describeProgress({ answered: draftCounts[draft.id] ?? 0, total: draftTotal ? countItems(draftTotal.sections) : 0 })}`}
            onPress={() => router.push({ pathname: '/walk/[id]', params: { id: draft.id } })}
            style={[styles.row, { backgroundColor: p.panel, borderColor: p.accent }]}
          >
            <Text style={[styles.rowTitle, { color: p.ink }]}>Resume draft from {draft.date}</Text>
            <Text style={[styles.muted, { color: p.muted }]}>{draft.templateName} · {draftCounts[draft.id] ?? 0} answered so far</Text>
          </Pressable>
        </>
      ) : null}

      <SectionLabel>Open deficiencies</SectionLabel>
      {open.length === 0 ? <Body muted>No open deficiencies</Body> : null}
      {open.map((d) => (
        <DeficiencyRow key={d.id} deficiency={d} onPress={() => router.push({ pathname: '/deficiency/[id]', params: { id: d.id } })} />
      ))}

      <SectionLabel>Inspection history</SectionLabel>
      {finished.length === 0 ? <Body muted>No finished inspections yet.</Body> : null}
      {finished.map((i) => {
        const found = own.filter((d) => d.inspectionId === i.id).length;
        const text = `${i.date}. ${i.templateName}. ${found} deficienc${found === 1 ? 'y' : 'ies'} found.`;
        return (
          <Pressable
            key={i.id}
            accessibilityRole="button"
            accessibilityLabel={text}
            accessibilityHint="Opens the report"
            onPress={() => router.push({ pathname: '/report/[id]', params: { id: i.id } })}
            style={[styles.row, { backgroundColor: p.panel, borderColor: p.rule }]}
          >
            <Text style={[styles.rowTitle, tabular, { color: p.ink }]}>{i.date}</Text>
            <Text style={[styles.muted, { color: p.muted }]}>{i.templateName}{i.inspector ? ` · ${i.inspector}` : ''} · {found} found</Text>
          </Pressable>
        );
      })}

      {corrected.length > 0 ? (
        <>
          <SectionLabel>Corrected</SectionLabel>
          {corrected.map((d) => (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              accessibilityLabel={`${d.itemText}. ${describeDeficiencyAge(d)}.`}
              onPress={() => router.push({ pathname: '/deficiency/[id]', params: { id: d.id } })}
              style={[styles.row, { backgroundColor: p.panel, borderColor: p.rule }]}
            >
              <Text style={[styles.rowTitle, { color: p.ink }]}>{d.itemText}</Text>
              <Text style={[styles.muted, tabular, { color: p.muted }]}>{describeDeficiencyAge(d)}</Text>
            </Pressable>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  panel: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.l, gap: space.s },
  line: { fontSize: 18, fontWeight: '600' },
  muted: { fontSize: 15, lineHeight: 21 },
  row: { minHeight: MIN_TARGET, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.l, marginBottom: space.s },
  rowTitle: { fontSize: 17, fontWeight: '700', marginBottom: 2 },
});
