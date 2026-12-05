import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { saveCorrection } from '../../src/data/repository';
import { dateKey, fromDateKey } from '../../src/domain/dates.ts';
import { correctDeficiency, describeDeficiencyAge, reopenDeficiency } from '../../src/domain/inspection.ts';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, DateField, Field, Screen, SectionLabel, Title } from '../../src/ui/components';
import { hapticSuccess } from '../../src/ui/haptics';
import { SeverityTag } from '../../src/ui/Tags';
import { space, tabular, useFlareTheme } from '../../src/ui/theme';

export default function DeficiencyDetail() {
  const { p } = useFlareTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { deficiencies, sites, today, refresh } = useRecords();
  const d = deficiencies.find((x) => x.id === id);
  const [on, setOn] = useState<string | null>(today);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!d) {
    return <Screen><Body>This deficiency is no longer in your records.</Body><Button kind="quiet" label="Close" onPress={() => router.back()} /></Screen>;
  }
  const site = sites.find((s) => s.id === d.siteId);

  const write = async (next: typeof d) => {
    setBusy(true);
    setError(null);
    try {
      await saveCorrection(next);
      hapticSuccess();
      await refresh();
      router.back();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This change could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const markCorrected = () => {
    try {
      if (!on) throw new RangeError('Choose the date it was corrected.');
      void write(correctDeficiency(d, on, note, dateKey(new Date())));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This change could not be saved.');
    }
  };

  const reopen = () => Alert.alert(
    'Reopen this deficiency?',
    'The correction date and note are cleared and it counts as open again.',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Reopen', onPress: () => void write(reopenDeficiency(d)) }],
  );

  return (
    <Screen>
      <Title kicker={site?.name ?? 'Site'} title={d.itemText} note={d.sectionTitle} />
      {error ? <Banner tone="error" text={error} /> : null}
      <View style={styles.facts}>
        <SeverityTag severity={d.severity} />
        <Text style={[styles.line, tabular, { color: p.ink }]}>{describeDeficiencyAge(d)}</Text>
      </View>
      {d.note ? <Body>{d.note}</Body> : <Body muted>No note was entered when it was found.</Body>}

      {d.correctedOn === null ? (
        <>
          <SectionLabel>Mark corrected</SectionLabel>
          <DateField label="Corrected on" value={on} onChange={setOn} minimumDate={fromDateKey(d.foundOn)} maximumDate={new Date()} />
          <Field label="Correction note" help="What was done, and by whom." value={note} onChangeText={setNote} multiline maxLength={500} />
          <Button label="Mark corrected" disabled={busy} onPress={markCorrected} />
          <Body muted>A corrected deficiency stays in the site history.</Body>
        </>
      ) : (
        <>
          <SectionLabel>Correction</SectionLabel>
          <Body>{d.correctionNote || 'No correction note was entered.'}</Body>
          <Button kind="quiet" label="Reopen deficiency" disabled={busy} onPress={reopen} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  facts: { gap: space.s, marginBottom: space.l },
  line: { fontSize: 16 },
});
