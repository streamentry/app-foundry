import { useMemo } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useReviewAtRest } from '@foundry/review-request';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { countItems } from '../src/domain/checklist.ts';
import { review } from '../src/review';
import { SEVERITIES, SEVERITY_LABELS, type Deficiency, type Severity } from '../src/domain/types.ts';
import type { SiteSummary } from '../src/domain/site.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, HeaderLink, SectionLabel, Title } from '../src/ui/components';
import { SiteRow } from '../src/ui/Rows';
import { fonts, RADIUS, space, tabular, useFlareTheme } from '../src/ui/theme';

type Row =
  | { t: 'top' }
  | { t: 'label'; id: string; text: string }
  | { t: 'site'; id: string; summary: SiteSummary };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function severityLine(open: readonly Deficiency[]): string {
  const counts: Record<Severity, number> = { minor: 0, major: 0, critical: 0 };
  for (const d of open) counts[d.severity] += 1;
  return [...SEVERITIES].reverse().map((s) => `${counts[s]} ${SEVERITY_LABELS[s].toLowerCase()}`).join(', ');
}

function OpenCount({ open, siteCount }: { open: readonly Deficiency[]; siteCount: number }) {
  const { p } = useFlareTheme();
  const n = open.length;
  const label = n === 0 ? 'No open deficiencies' : `${plural(n, 'open deficiency', 'open deficiencies')}. ${severityLine(open)}. View the list`;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={n === 0}
      onPress={() => router.push('/deficiencies')}
      style={[styles.hero, { backgroundColor: p.panel, borderColor: p.rule }]}
    >
      <Text style={[styles.heroLabel, { color: p.muted }]}>OPEN DEFICIENCIES</Text>
      <Text style={[styles.heroNumber, tabular, { color: n > 0 ? p.deficient : p.ink }]}>{n}</Text>
      <Text style={[styles.heroNote, { color: p.muted }]}>
        {n === 0 ? 'No open deficiencies' : `${severityLine(open)}, across ${plural(siteCount, 'site', 'sites')}`}
      </Text>
    </Pressable>
  );
}

export default function Home() {
  useReviewAtRest(review);
  const { p } = useFlareTheme();
  const insets = useSafeAreaInsets();
  const { loading, error, summaries, openDeficiencies, templates, draftCounts, today, refresh } = useRecords();
  const totals = useMemo(() => new Map(templates.map((t) => [t.name, countItems(t.sections)])), [templates]);
  const sitesWithOpen = new Set(openDeficiencies.map((d) => d.siteId)).size;

  const rows = useMemo<Row[]>(() => {
    const due = summaries.filter((s) => s.due.status === 'overdue' || s.due.status === 'dueSoon');
    const out: Row[] = [{ t: 'top' }];
    if (due.length) out.push({ t: 'label', id: 'due', text: 'Due' }, ...due.map((summary) => ({ t: 'site' as const, id: `due-${summary.site.id}`, summary })));
    if (summaries.length) out.push({ t: 'label', id: 'all', text: 'All sites' }, ...summaries.map((summary) => ({ t: 'site' as const, id: summary.site.id, summary })));
    return out;
  }, [summaries]);

  const draftTotal = (s: SiteSummary): number | undefined => (s.draft ? totals.get(s.draft.templateName) : undefined);
  const start = () => router.push(summaries.length ? '/new-inspection' : '/site-form');

  const renderRow = ({ item }: { item: Row }) => {
    if (item.t === 'label') return <SectionLabel>{item.text}</SectionLabel>;
    if (item.t === 'site') {
      const s = item.summary;
      return (
        <SiteRow
          summary={s}
          draftAnswered={s.draft ? draftCounts[s.draft.id] ?? 0 : undefined}
          draftTotal={draftTotal(s)}
          onPress={() => router.push({ pathname: '/site/[id]', params: { id: s.site.id } })}
        />
      );
    }
    return (
      <View>
        <Title
          kicker={`FlareCheck · ${today}`}
          title="Needs attention"
          note="Open deficiencies and sites due for inspection, from what you have recorded."
          right={<HeaderLink label="Settings" onPress={() => router.push('/settings')} />}
        />
        {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} action={{ label: 'Retry', onPress: () => void refresh() }} /> : null}
        {loading ? <ActivityIndicator accessibilityLabel="Loading records" color={p.accent} /> : null}
        {!loading && !error ? <OpenCount open={openDeficiencies} siteCount={sitesWithOpen} /> : null}
        {!loading && !error && summaries.length === 0 ? (
          <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
            <Text style={[styles.emptyTitle, { color: p.ink }]}>Your inspection records stay on this phone.</Text>
            <Body muted>
              Add a site, walk the checklist item by item with Pass, Deficient or N/A, and share a PDF report when you finish. Deficiencies carry forward to the next visit. There is no account.
            </Body>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: p.canvas }}>
      <FlashList
        data={rows}
        renderItem={renderRow}
        keyExtractor={(r) => (r.t === 'top' ? 'top' : r.t === 'label' ? `label-${r.id}` : r.id)}
        getItemType={(r) => r.t}
        extraData={draftCounts}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: insets.top + space.l, paddingBottom: 170 + insets.bottom }}
      />
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.m, backgroundColor: p.canvas, borderTopColor: p.rule }]}>
        <View style={styles.column}>
          <Button label={summaries.length ? 'New inspection' : 'Add your first site'} onPress={start} />
          {summaries.length ? <Button kind="quiet" label="Add a site" onPress={() => router.push('/site-form')} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  column: { width: '100%', maxWidth: 720, alignSelf: 'center' },
  hero: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.l, marginBottom: space.s },
  heroLabel: { fontFamily: fonts.display, fontSize: 14, fontWeight: '700', letterSpacing: 1.6 },
  heroNumber: { fontSize: 44, lineHeight: 52, fontWeight: '800' },
  heroNote: { fontSize: 15, lineHeight: 22 },
  empty: { borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.xl, marginTop: space.s },
  emptyTitle: { fontSize: 22, lineHeight: 28, fontWeight: '800', marginBottom: space.s },
  footer: { position: 'absolute', start: 0, end: 0, bottom: 0, paddingHorizontal: 20, paddingTop: space.m, borderTopWidth: StyleSheet.hairlineWidth },
});
