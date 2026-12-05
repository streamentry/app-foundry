import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { deleteCalculation } from '../../src/data/repository';
import { byNewest, KIND_LABELS, type SavedCalculation } from '../../src/domain/index.ts';
import { shareSheetCSV, shareSheetText } from '../../src/services/files';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, ListScreen, PageHeader } from '../../src/ui/components';
import { CalculationView } from '../../src/ui/results';
import { fonts, space, useBenchTheme } from '../../src/ui/theme';

function SavedCard({ saved, onDelete }: { saved: SavedCalculation; onDelete: () => void }) {
  const { p } = useBenchTheme();
  return (
    <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
      <Text accessibilityRole="header" style={[styles.cardTitle, { color: p.ink }]}>{saved.title}</Text>
      <Text style={[styles.cardMeta, { color: p.muted }]}>{`${KIND_LABELS[saved.calculation.kind]} · saved ${saved.savedAt.slice(0, 10)}`}</Text>
      <CalculationView calculation={saved.calculation} showInputs />
      <Button kind="danger" label="Delete this calculation" onPress={onDelete} />
    </View>
  );
}

export default function SheetDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { sheets, calculations, refresh } = useRecords();
  const sheet = sheets.find((s) => s.id === id);
  const calcs = calculations.filter((c) => c.sheetId === id).sort(byNewest);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);

  if (!sheet) {
    return (
      <ListScreen header={<Body>This job sheet is no longer here.</Body>} data={[]} keyExtractor={(c: SavedCalculation) => c.id}
        renderItem={() => null} footer={<Button label="Back" onPress={() => router.back()} />} />
    );
  }

  const share = async (task: () => Promise<void>) => {
    setMessage(null);
    try { await task(); } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'The sheet could not be shared.', tone: 'error' });
    }
  };

  const remove = (saved: SavedCalculation) => Alert.alert(
    `Delete ${saved.title}?`,
    'This removes the calculation and its working from this sheet. This cannot be undone.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: () => {
          deleteCalculation(saved.id).then(refresh).catch((e: unknown) => {
            setMessage({ text: e instanceof Error ? e.message : 'The calculation could not be deleted.', tone: 'error' });
          });
        },
      },
    ],
  );

  return (
    <ListScreen
      header={
        <View>
          <PageHeader reference="JOB SHEET" title={sheet.name} note={sheet.note || undefined} />
          {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}
          <Button label="Share as text" onPress={() => void share(() => shareSheetText(sheet))} />
          <Button kind="quiet" label="Share as CSV" onPress={() => void share(() => shareSheetCSV(sheet))} />
          <Button kind="quiet" label="Edit sheet" hint="Edits the sheet name and note" onPress={() => router.push({ pathname: '/sheet-form', params: { id: sheet.id } })} />
        </View>
      }
      data={calcs}
      keyExtractor={(c) => c.id}
      renderItem={(c) => <SavedCard saved={c} onDelete={() => remove(c)} />}
      empty={
        <View style={styles.empty}>
          <Body muted>Saved calculations appear here. Run a calculation and choose Save to a job sheet.</Body>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 8, padding: space.l, marginTop: space.l },
  cardTitle: { fontFamily: fonts.body, fontSize: 20, fontWeight: '800' },
  cardMeta: { fontFamily: fonts.body, fontSize: 14, marginTop: 2, marginBottom: space.m },
  empty: { marginTop: space.xl },
});
