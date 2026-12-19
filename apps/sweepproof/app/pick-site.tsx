import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Icon } from '@foundry/icons';
import {
  isOpen,
  siteMatchesQuery,
  siteToday,
  type Site,
  type SiteToday,
} from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { errorText } from '../src/ui/confirm';
import { Button, Choice, IconButton } from '../src/ui/controls';
import { formatWindow } from '../src/ui/format';
import { Banner, EmptyState } from '../src/ui/layout';
import { ListScreen } from '../src/ui/ListScreen';
import { useNow } from '../src/ui/motion';
import { fonts, MIN_TARGET, PANEL_RADIUS, space, useSweepTheme } from '../src/ui/theme';
import { useStartVisit } from '../src/ui/useStartVisit';
import { GlyphTile, StateChip } from '../src/ui/visuals';

const SCOPES = ['today', 'all'] as const;
type Scope = (typeof SCOPES)[number];

interface PickRow {
  readonly site: Site;
  readonly window: string | null;
  readonly today: SiteToday;
  readonly expected: boolean;
  readonly resume: boolean;
}

const byExpectedThenWindow = (a: PickRow, b: PickRow): number =>
  Number(!a.expected) - Number(!b.expected) ||
  (a.site.windowStart ?? 1441) - (b.site.windowStart ?? 1441) ||
  a.site.name.localeCompare(b.site.name);

export default function PickSite() {
  const { p } = useSweepTheme();
  const { loading, error: loadError, sites, visits, today } = useRecords();
  const startVisit = useStartVisit();
  const now = useNow(60_000);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');
  const [scope, setScope] = useState<Scope>('today');

  const allRows = useMemo<PickRow[]>(
    () =>
      sites
        .map((site) => {
          const t = siteToday(site, visits, today, now);
          return {
            site,
            window: formatWindow(site.windowStart, site.windowEnd),
            today: t,
            expected: t.state !== 'notExpected',
            resume: visits.some((v) => v.siteId === site.id && isOpen(v)),
          };
        })
        .sort(byExpectedThenWindow),
    [sites, visits, today, now],
  );

  const expectedCount = allRows.filter((r) => r.expected).length;
  const rows = useMemo(() => {
    const searched = allRows.filter((r) => siteMatchesQuery(r.site, query));
    return scope === 'today' ? searched.filter((r) => r.expected) : searched;
  }, [allRows, query, scope]);

  const pick = async (siteId: string) => {
    if (busy) return;
    setBusy(true);
    try {
      router.back();
      await startVisit(siteId);
    } catch (e: unknown) {
      setError(errorText(e, 'The visit could not be started.'));
      setBusy(false);
    }
  };

  const clearQuery = () => setQuery('');
  const header = (
    <View>
      {loadError || error ? (
        <Banner
          tone="error"
          text={error ?? loadError ?? ''}
          onDismiss={error ? () => setError(null) : undefined}
        />
      ) : null}
      {loading ? <ActivityIndicator accessibilityLabel="Loading sites" color={p.accent} /> : null}
      <View style={[styles.searchRow, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <Icon name="search" size={20} color={p.muted} />
        <TextInput
          accessibilityLabel="Search sites"
          accessibilityHint="Matches site name, address or contact"
          value={query}
          onChangeText={setQuery}
          placeholder="Name, address or contact"
          placeholderTextColor={p.muted}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          maxLength={80}
          style={[styles.searchInput, { color: p.ink }]}
        />
        {query.length > 0 ? (
          <IconButton icon="close" label="Clear search" well={false} onPress={clearQuery} />
        ) : null}
      </View>
      <Choice<Scope>
        label="Show"
        options={SCOPES}
        value={scope}
        onChange={setScope}
        labels={{ today: `Expected today (${expectedCount})`, all: `All sites (${sites.length})` }}
      />
      <Text accessibilityLiveRegion="polite" style={[styles.count, { color: p.muted }]}>
        {query.trim()
          ? `Showing ${rows.length} of ${scope === 'today' ? expectedCount : sites.length}`
          : `${rows.length} ${rows.length === 1 ? 'site' : 'sites'}`}
      </Text>
    </View>
  );

  const empty =
    loading || loadError ? undefined : query.trim() ? (
      <EmptyState icon="search" title="No matching sites">
        <Button kind="quiet" label="Clear search" icon="close" onPress={clearQuery} />
      </EmptyState>
    ) : scope === 'today' && expectedCount === 0 ? (
      <EmptyState icon="calendar" title="Nothing expected today">
        <Button kind="quiet" label="Show all sites" icon="filter" onPress={() => setScope('all')} />
      </EmptyState>
    ) : (
      <EmptyState icon="broom" title="No sites yet">
        <Button label="Add site" icon="add" onPress={() => router.replace('/site-form')} />
      </EmptyState>
    );

  return (
    <ListScreen<PickRow>
      data={rows}
      keyExtractor={(r) => r.site.id}
      header={header}
      empty={empty}
      renderItem={(r) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${r.resume ? 'Resume' : 'Start'} a visit at ${r.site.name}`}
          onPress={() => void pick(r.site.id)}
          style={({ pressed }) => [
            styles.row,
            { backgroundColor: p.panel, borderColor: p.rule, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <GlyphTile icon="business" size={44} />
          <View style={styles.body}>
            <Text style={[styles.name, { color: p.ink }]} numberOfLines={2}>
              {r.site.name}
            </Text>
            <StateChip state={r.today.state} />
            {r.window ? <Text style={[styles.meta, { color: p.muted }]}>{r.window}</Text> : null}
          </View>
          <Icon name={r.resume ? 'timer' : 'play'} size={22} color={p.accent} />
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  searchRow: {
    minHeight: MIN_TARGET + 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingStart: space.m,
    paddingEnd: space.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    marginBottom: space.m,
  },
  searchInput: { flex: 1, minHeight: MIN_TARGET, fontSize: 17, fontFamily: fonts.body },
  count: { fontFamily: fonts.body, fontSize: 14, marginTop: -space.s, marginBottom: space.m },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    minHeight: Math.max(72, MIN_TARGET + 24),
    padding: space.m,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: PANEL_RADIUS,
    marginBottom: space.m,
  },
  body: { flex: 1, gap: space.xs },
  name: { fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, fontWeight: '600' },
  meta: { fontFamily: fonts.body, fontSize: 14 },
});
