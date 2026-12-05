import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import type { Result } from '../src/domain';
import { useRecords } from '../src/state/AppState';
import { Banner, Body, Button, Screen, StampButton } from '../src/ui/components';
import { Details, ProjectAndJoint, WelderAndProcess } from '../src/ui/inspect-fields';
import { Stamp } from '../src/ui/stamp';
import { space, useBeadTheme } from '../src/ui/theme';
import { useInspectForm, type InspectParams } from '../src/ui/useInspectForm';

function StampedOverlay({ result }: { result: Result }) {
  const { p } = useBeadTheme();
  return (
    <View style={[styles.overlay, { backgroundColor: p.canvas }]} accessibilityLiveRegion="polite">
      <Stamp word={result} color={result === 'ACCEPT' ? p.accept : p.reject} size="large" animate />
    </View>
  );
}

function Closed({ text }: { text: string }) {
  return (
    <Screen>
      <Body>{text}</Body>
      <Button kind="quiet" label="Close" onPress={() => router.back()} />
    </Screen>
  );
}

export default function Inspect() {
  const { p } = useBeadTheme();
  const params = useLocalSearchParams<InspectParams>();
  const { data } = useRecords();
  const form = useInspectForm(params);
  const { draft, set, original, stamped } = form;

  if (form.blocked) {
    return <Closed text={original ? 'This ticket has already been corrected.' : 'The ticket to correct is no longer in your records.'} />;
  }
  const ready = data.welders.length > 0 && data.projects.length > 0;
  const footer = (
    <View style={styles.stamps}>
      <StampButton word="REJECT" color={p.reject} disabled={stamped !== null} onPress={() => void form.stamp('REJECT')} hint="Needs a defect type. The ticket cannot be edited afterwards." />
      <StampButton word="ACCEPT" color={p.accept} disabled={stamped !== null} onPress={() => void form.stamp('ACCEPT')} hint="The ticket cannot be edited afterwards." />
    </View>
  );

  return (
    <Screen footer={ready ? footer : undefined} overlay={stamped ? <StampedOverlay result={stamped} /> : undefined}>
      {form.error ? <Banner tone="error" text={form.error} onDismiss={form.clearError} /> : null}
      {original ? (
        <Banner text={`Correction of ${original.jointId} on ${original.date}. The original stays on file and stops counting toward continuity once this ticket is logged.`} />
      ) : null}
      {data.welders.length === 0 ? (
        <>
          <Body>Add a welder before logging an inspection.</Body>
          <Button label="Add a welder" onPress={() => router.replace('/welder-form')} />
        </>
      ) : (
        <>
          <ProjectAndJoint data={data} draft={draft} set={set} />
          {data.projects.length > 0 ? (
            <>
              <WelderAndProcess data={data} draft={draft} set={set} onWelder={form.chooseWelder} />
              <Details data={data} draft={draft} set={set} today={new Date()} />
              <Body muted>Tickets are permanent once stamped. To fix a mistake, log a correction from the ticket.</Body>
            </>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  stamps: { flexDirection: 'row', gap: space.m },
  overlay: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
