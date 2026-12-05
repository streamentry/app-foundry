import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { LINEAR_KEYS } from '../domain/model';
import type { JobSummary } from '../domain/summary';
import { Body, Button, SectionLabel } from './components';
import { LinearList, PlaneRow, SummaryBlock } from './takeoff';
import { fonts, RADIUS, space, usePitchTheme } from './theme';

/** The Measure segment: planes as takeoff rows, job-level linear measures and the ruled summary block. */
export function MeasureTab({ summary }: { summary: JobSummary }) {
  const { p } = usePitchTheme();
  const { job, planes, roof } = summary;
  const addPlane = () => router.push({ pathname: '/plane-form', params: { jobId: job.id } });
  const linearEmpty = LINEAR_KEYS.every((k) => job[k] === 0);
  return (
    <View>
      <SectionLabel>Roof planes</SectionLabel>
      {planes.length === 0 ? (
        <View style={[styles.empty, { borderColor: p.rule, backgroundColor: p.panel }]}>
          <Text style={[styles.emptyTitle, { color: p.ink }]}>No planes yet</Text>
          <Body muted>
            Add one row for each roof plane: its footprint length and width, as seen from above, and its pitch as rise in 12.
            Measure with a tape, a laser or from a report you already have. PitchSquare does not measure anything itself.
          </Body>
        </View>
      ) : (
        <View style={[styles.list, { borderColor: p.rule }]}>
          {planes.map((pl) => (
            <PlaneRow key={pl.id} plane={pl} job={job} onPress={() => router.push({ pathname: '/plane-form', params: { jobId: job.id, id: pl.id } })} />
          ))}
        </View>
      )}
      <Button label={planes.length ? 'Add a plane' : 'Add the first plane'} onPress={addPlane} />

      <SectionLabel>Linear measures</SectionLabel>
      <LinearList job={job} />
      {linearEmpty ? <Body muted>Enter eaves, rakes, ridges, hips and valleys to get starter and ridge cap lengths.</Body> : null}
      <Button kind="quiet" label="Edit linear measures" onPress={() => router.push({ pathname: '/linear-form', params: { jobId: job.id } })} />

      <SectionLabel>Totals</SectionLabel>
      {planes.length === 0 ? <Body muted>Totals appear once there is at least one plane.</Body> : null}
      <SummaryBlock job={job} totals={roof} />
      <Body muted>Waste and bundles per square come from this job&apos;s settings. Change them with Edit job.</Body>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1, borderRadius: RADIUS, padding: space.l, marginBottom: space.s },
  emptyTitle: { fontFamily: fonts.display, fontSize: 20, fontWeight: '700', marginBottom: space.xs },
  list: { borderWidth: 1, borderRadius: RADIUS, overflow: 'hidden' },
});
