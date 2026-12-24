import { useState } from 'react';
import { Alert, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useTrack } from '@foundry/telemetry';
import { span, type Period } from '../src/domain/periods.ts';
import { statement, statementText } from '../src/domain/statement.ts';
import { count, plainDay, stops } from '../src/domain/words.ts';
import { useBook } from '../src/store.ts';
import { PickOne, PlainButton, StampButton } from '../src/ui/controls.tsx';
import { Missing } from '../src/ui/Missing.tsx';
import { Move } from '../src/ui/Moves.tsx';
import { Perforation, ScrollSheet } from '../src/ui/Paper.tsx';
import { Mark, Say } from '../src/ui/Say.tsx';
import { usePalette } from '../src/ui/theme.ts';
import { useToday } from '../src/useToday.ts';

const PERIODS: readonly { readonly value: Period; readonly label: string }[] = [
  { value: 'this_month', label: 'This month' },
  { value: 'last_month', label: 'Last month' },
  { value: 'all_time', label: 'All time' },
];

export default function StatementPage() {
  const { id = '' } = useLocalSearchParams<{ id?: string }>();
  const p = usePalette();
  const today = useToday();
  const track = useTrack();
  const { book, settings } = useBook();
  const [period, setPeriod] = useState<Period>('this_month');

  const customer = book.customers.find((c) => c.id === id);
  if (!customer) return <Missing />;
  const { from, to } = span(period, today, book, id);
  const s = statement(book, id, from, to);

  const send = (): void => {
    Share.share({
      message: statementText(s, { business: settings.business, customer: customer.name }),
    }).then(
      (r) => {
        if (r.action === Share.sharedAction) track('feature_used', { feature: 'statement_shared' });
      },
      () => Alert.alert('Not shared', 'The share sheet did not open. Try again.'),
    );
  };

  return (
    <ScrollSheet>
      <PickOne name="Period" options={PERIODS} value={period} onPick={setPeriod} />
      <View
        style={{
          backgroundColor: p.stub,
          borderWidth: 1,
          borderColor: p.rule,
          padding: 16,
          gap: 14,
        }}
      >
        <View style={{ gap: 4 }}>
          {settings.business.trim() === '' ? null : (
            <Say kind="head" tone="faint">
              {settings.business}
            </Say>
          )}
          <Say kind="title" style={{ fontSize: 24 }}>
            {customer.name}
          </Say>
          <Say tone="faint">
            {plainDay(from)} to {plainDay(to)}
          </Say>
        </View>
        <Perforation />
        {s.rows.length === 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Mark name="empty" size={20} tone="faint" />
            <Say style={{ flex: 1 }}>No crates held and none moved in this period.</Say>
          </View>
        ) : (
          s.rows.map((r) => (
            <View
              key={r.typeId}
              accessible
              accessibilityLabel={`${r.name}: held at start ${r.opening}, out ${r.out}, back ${r.back}, lost ${r.lost}, held at end ${r.closing}`}
              style={{ gap: 6 }}
            >
              <Say kind="name">{r.name}</Say>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 6 }}>
                <Held word="Start" n={r.opening} />
                <Move way="out" n={r.out} />
                <Move way="back" n={r.back} />
                <Move way="lost" n={r.lost} />
                <Held word="End" n={r.closing} />
              </View>
            </View>
          ))
        )}
        <Say kind="small" tone="faint">
          The text has these counts, then {stops(s.stops.length)} with day and counts. Your notes
          are not in it.
        </Say>
      </View>
      {settings.business.trim() === '' ? (
        <View style={{ alignItems: 'flex-start' }}>
          <PlainButton
            label="Add business name"
            icon="business"
            onPress={() => router.push('/settings')}
          />
        </View>
      ) : null}
      <StampButton label="Share statement" icon="share" onPress={send} />
    </ScrollSheet>
  );
}

function Held({ word, n }: { word: string; n: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Say kind="head" tone="faint">
        {word}
      </Say>
      <Say kind="count">{count(n)}</Say>
    </View>
  );
}
