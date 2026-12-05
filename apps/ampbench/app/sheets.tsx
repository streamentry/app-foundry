import { router } from 'expo-router';
import { Text } from 'react-native';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, ListScreen, PageHeader, Row } from '../src/ui/components';
import { fonts, useBenchTheme } from '../src/ui/theme';

export default function Sheets() {
  const { p } = useBenchTheme();
  const { summaries, error } = useRecords();
  return (
    <ListScreen
      header={
        <>
          <PageHeader reference="JOB SHEETS" title="Your jobs" note="A sheet keeps the calculations for one job, with their working." />
          {error ? <Banner tone="error" text={`Records could not be opened: ${error}`} /> : null}
        </>
      }
      data={summaries}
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
        <>
          <Text style={{ color: p.ink, fontFamily: fonts.body, fontSize: 18, fontWeight: '800', marginBottom: 8 }}>Saved calculations appear here</Text>
          <Body muted>Create a sheet now, or save a calculation and name its job at the same time.</Body>
        </>
      }
      footer={<Button label="New job sheet" onPress={() => router.push('/sheet-form')} />}
    />
  );
}
