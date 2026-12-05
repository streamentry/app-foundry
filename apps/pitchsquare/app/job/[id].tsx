import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Body, Button, HeaderLink, PanelHeader, Screen, Segmented } from '../../src/ui/components';
import { EstimateTab } from '../../src/ui/EstimateTab';
import { MeasureTab } from '../../src/ui/MeasureTab';
import { useRecords } from '../../src/state/AppState';
import { formatCenti, formatMoney } from '../../src/domain/units';

type Tab = 'measure' | 'estimate';
const TABS: readonly Tab[] = ['measure', 'estimate'];
const TAB_LABELS: Readonly<Record<Tab, string>> = { measure: 'Measure', estimate: 'Estimate' };

export default function JobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { summaries, settings, loading } = useRecords();
  const [tab, setTab] = useState<Tab>('measure');
  const summary = summaries.find((s) => s.job.id === id);

  if (!summary) {
    return (
      <Screen>
        <Stack.Screen options={{ title: 'Job' }} />
        <Body>{loading ? 'Loading this job…' : 'This job is no longer here. It may have been deleted.'}</Body>
        {!loading ? <Button label="Back to jobs" onPress={() => router.dismissTo('/')} /> : null}
      </Screen>
    );
  }

  const { job, roof, estimate } = summary;
  const note = [job.address, job.date].filter(Boolean).join(' · ');
  const headline = estimate.lines.length > 0
    ? `${formatCenti(roof.squaresWasteCenti)} squares with waste · ${formatMoney(estimate.totalCents, settings.currency)}`
    : `${formatCenti(roof.squaresWasteCenti)} squares with waste`;
  return (
    <Screen>
      <Stack.Screen options={{
        title: '',
        headerRight: () => <HeaderLink label="Edit job" onPress={() => router.push({ pathname: '/job-form', params: { id: job.id } })} />,
      }}
      />
      <PanelHeader title={job.client} note={`${note}\n${headline}`} />
      <Segmented options={TABS} value={tab} onChange={setTab} labels={TAB_LABELS} />
      {tab === 'measure' ? <MeasureTab summary={summary} /> : <EstimateTab summary={summary} settings={settings} />}
    </Screen>
  );
}
