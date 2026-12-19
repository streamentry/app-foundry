import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { filterSheets, type SheetSort } from '../src/domain/index.ts';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, ListScreen, PageHeader, Row, SearchBox } from '../src/ui/components';
import { fonts, MIN_TARGET, space, useBenchTheme } from '../src/ui/theme';

export default function Sheets() {
  const { p } = useBenchTheme();
  const { summaries, calculations, error } = useRecords();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SheetSort>('recent');
  const visible = useMemo(
    () => filterSheets(summaries, calculations, query, sort),
    [summaries, calculations, query, sort],
  );
  const filtering = query.trim().length > 0;
  return (
    <ListScreen
      header={
        <>
          <PageHeader
            reference="JOB SHEETS"
            title="Your jobs"
            note="A sheet keeps the calculations for one job, with their working."
          />
          {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
          {summaries.length > 0 ? (
            <>
              <SearchBox
                label="Search job sheets"
                hint="Matches sheet name, note or saved calculation title or type"
                value={query}
                onChangeText={setQuery}
                placeholder="Sheet, note or calculation"
              />
              <View style={styles.metaRow}>
                <Text accessibilityLiveRegion="polite" style={[styles.count, { color: p.muted }]}>
                  {filtering
                    ? `Showing ${visible.length} of ${summaries.length} sheets`
                    : `${summaries.length} ${summaries.length === 1 ? 'sheet' : 'sheets'}`}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Sort job sheets: ${sort === 'recent' ? 'most recent first' : 'name A to Z'}. Tap to change`}
                  onPress={() => setSort((v) => (v === 'recent' ? 'name' : 'recent'))}
                  style={[styles.sortButton, { backgroundColor: p.panel, borderColor: p.rule }]}
                >
                  <Text style={[styles.sortText, { color: p.accent }]}>
                    {sort === 'recent' ? 'Sort: Recent' : 'Sort: Name A–Z'}
                  </Text>
                </Pressable>
              </View>
            </>
          ) : null}
        </>
      }
      data={visible}
      keyExtractor={(s) => s.sheet.id}
      renderItem={(s) => (
        <Row
          title={s.sheet.name}
          detail={`${s.count} ${s.count === 1 ? 'calculation' : 'calculations'}${s.sheet.note ? ` · ${s.sheet.note}` : ''}`}
          trailing={s.lastAt.slice(0, 10)}
          accessibilityLabel={`${s.sheet.name}, ${s.count} ${s.count === 1 ? 'calculation' : 'calculations'}, last used ${s.lastAt.slice(0, 10)}`}
          onPress={() => router.push({ pathname: '/sheet/[id]', params: { id: s.sheet.id } })}
        />
      )}
      empty={
        summaries.length > 0 && filtering ? (
          <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.well }]}>
            <Text style={[styles.emptyTitle, { color: p.ink }]}>No matching sheets</Text>
            <Body muted>Try another sheet name, note or calculation.</Body>
            <Button kind="quiet" label="Clear search" onPress={() => setQuery('')} />
          </View>
        ) : (
          <>
            <Text
              style={{
                color: p.ink,
                fontFamily: fonts.body,
                fontSize: 18,
                fontWeight: '800',
                marginBottom: 8,
              }}
            >
              Saved calculations appear here
            </Text>
            <Body muted>
              Create a sheet now, or save a calculation and name its job at the same time.
            </Body>
          </>
        )
      }
      footer={<Button label="New job sheet" onPress={() => router.push('/sheet-form')} />}
    />
  );
}

const styles = StyleSheet.create({
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.s,
    marginBottom: space.m,
  },
  count: { flex: 1, fontFamily: fonts.body, fontSize: 14 },
  sortButton: {
    minHeight: MIN_TARGET,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: space.m,
  },
  sortText: { fontFamily: fonts.body, fontSize: 15, fontWeight: '600' },
  empty: { borderWidth: 1, borderRadius: 8, padding: space.l },
  emptyTitle: { fontFamily: fonts.body, fontSize: 18, fontWeight: '800', marginBottom: space.s },
});
