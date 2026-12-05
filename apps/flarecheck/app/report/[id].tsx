import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { getInspection, listResults } from '../../src/data/repository';
import { flattenItems } from '../../src/domain/checklist.ts';
import { progress, resultMap, sortDeficiencies } from '../../src/domain/inspection.ts';
import { REPORT_STATEMENT } from '../../src/domain/report.ts';
import type { Inspection, ItemResult } from '../../src/domain/types.ts';
import { shareReportPdf } from '../../src/services/report';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, Screen, SectionLabel, Title } from '../../src/ui/components';
import { DeficiencyRow } from '../../src/ui/Rows';
import { RADIUS, space, tabular, useFlareTheme } from '../../src/ui/theme';

function Count({ value, label, color }: { value: number; label: string; color?: string }) {
  const { p } = useFlareTheme();
  return (
    <View style={[styles.count, { backgroundColor: p.panel, borderColor: p.rule }]} accessible accessibilityLabel={`${value} ${label}`}>
      <Text style={[styles.countValue, tabular, { color: color ?? p.ink }]}>{value}</Text>
      <Text style={[styles.countLabel, { color: p.muted }]}>{label}</Text>
    </View>
  );
}

export default function Report() {
  const { p } = useFlareTheme();
  const { id, done } = useLocalSearchParams<{ id: string; done?: string }>();
  const { sites, deficiencies } = useRecords();
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [results, setResults] = useState<ItemResult[]>([]);
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: 'info' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    let alive = true;
    Promise.all([getInspection(id), listResults(id)]).then(([i, r]) => {
      if (!alive) return;
      if (i) { setInspection(i); setResults(r); } else setMissing(true);
    }).catch((e: unknown) => { if (alive) setMessage({ text: e instanceof Error ? e.message : 'This report could not be opened.', tone: 'error' }); });
    return () => { alive = false; };
  }, [id]);

  if (missing || !inspection) {
    return (
      <Screen>
        {message ? <Banner tone={message.tone} text={message.text} /> : null}
        {missing ? <><Body>This inspection is no longer in your records.</Body><Button kind="quiet" label="Back to home" onPress={() => router.dismissAll()} /></> : null}
      </Screen>
    );
  }

  const site = sites.find((s) => s.id === inspection.siteId);
  const sum = progress(inspection, results);
  const found = sortDeficiencies(deficiencies.filter((d) => d.inspectionId === inspection.id));
  const byKey = resultMap(results);
  const notChecked = flattenItems(inspection.sections).filter((i) => !byKey.has(i.key));

  const share = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await shareReportPdf(inspection.id);
    } catch (e: unknown) {
      setMessage({ text: e instanceof Error ? e.message : 'The report could not be shared.', tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen footer={<Button label={busy ? 'Making PDF' : 'Share PDF'} disabled={busy} onPress={() => void share()} />}>
      <Title kicker={`${inspection.date} · ${inspection.templateName}`} title={site?.name ?? 'Inspection report'} note={inspection.inspector ? `Inspector: ${inspection.inspector}` : undefined} />
      {done === '1' ? <Banner text="Inspection finished. The record is saved on this phone and can no longer be changed." /> : null}
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => setMessage(null)} /> : null}

      <SectionLabel>Summary</SectionLabel>
      <View style={styles.counts}>
        <Count value={sum.pass} label="Pass" color={p.pass} />
        <Count value={sum.deficient} label="Deficient" color={sum.deficient ? p.deficient : undefined} />
        <Count value={sum.na} label="N/A" />
        <Count value={sum.notChecked} label="Not checked" />
      </View>

      <SectionLabel>Deficiencies</SectionLabel>
      {found.length === 0 ? <Body muted>No deficiencies were recorded.</Body> : null}
      {found.map((d) => (
        <DeficiencyRow key={d.id} deficiency={d} onPress={() => router.push({ pathname: '/deficiency/[id]', params: { id: d.id } })} />
      ))}

      {notChecked.length > 0 ? (
        <>
          <SectionLabel>Not checked</SectionLabel>
          {notChecked.map((i) => <Body key={i.key} muted>{`${i.sectionTitle}: ${i.text}`}</Body>)}
        </>
      ) : null}
      <Body muted>{REPORT_STATEMENT}</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  counts: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s },
  count: { flexGrow: 1, flexBasis: 140, borderWidth: StyleSheet.hairlineWidth, borderRadius: RADIUS, padding: space.m },
  countValue: { fontSize: 34, fontWeight: '800' },
  countLabel: { fontSize: 15, fontWeight: '600' },
});
