import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { buildLedger, formatCoNumber, type LedgerRow, type ProjectSummary } from '../../src/domain/index.ts';
import { shareLedgerPdf } from '../../src/services/report';
import { useRecords } from '../../src/state/AppState';
import { Banner, Body, Button, PageHeader, SectionLabel } from '../../src/ui/components';
import { money, signedMoney } from '../../src/ui/format';
import { LedgerLine } from '../../src/ui/LedgerRow';
import { ListScreen } from '../../src/ui/ListScreen';
import { Amount, Row, Slip } from '../../src/ui/slip';
import { fonts, space, useSlipTheme } from '../../src/ui/theme';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function ProjectHeader({ summary, message, onDismiss, onShare, onEdit }: {
  summary: ProjectSummary; message: string | null; onDismiss: () => void; onShare: () => void; onEdit: () => void;
}) {
  const { p } = useSlipTheme();
  const { project } = summary;
  const c = project.currency;
  return (
    <View>
      <PageHeader reference={project.client ? project.client.toUpperCase() : 'PROJECT'} title={project.name} note={project.address || undefined} />
      {message ? <Banner tone="error" text={message} onDismiss={onDismiss} /> : null}
      <Slip>
        <Text style={[styles.caption, { color: p.muted }]}>REVISED CONTRACT SUM</Text>
        <Amount text={money(summary.revisedMinor, c)} size={34} />
        <View style={styles.rows}>
          <Row label="Original contract" value={money(summary.originalMinor, c)} />
          <Row label={`Approved changes (${summary.approvedCount})`} value={signedMoney(summary.approvedMinor, c)} />
          <Row label={`Pending, draft and sent (${summary.pendingCount})`} value={money(summary.pendingMinor, c)} muted />
          <Row label="Approved time impact" value={plural(summary.approvedDays, 'day', 'days')} muted />
        </View>
        <Text style={[styles.formula, { color: p.muted }]}>Revised sum = original contract + approved change orders. Pending, rejected and void slips are not counted.</Text>
      </Slip>
      <Button kind="quiet" label="Share ledger PDF" hint="Shares the ledger as a PDF" onPress={onShare} />
      <Button kind="quiet" label="Edit project" onPress={onEdit} />
      <SectionLabel>Change order ledger</SectionLabel>
    </View>
  );
}

export default function ProjectScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { projects, changeOrders, tombstones, summaries, settings, today } = useRecords();
  const [message, setMessage] = useState<string | null>(null);
  const project = projects.find((x) => x.id === id);
  const summary = summaries.find((s) => s.project.id === id);

  if (!project || !summary) {
    return <ListScreen<string> data={[]} keyExtractor={(x) => x} renderItem={() => <View />} header={<Body>This project no longer exists.</Body>} />;
  }
  const c = project.currency;
  const rows = buildLedger(project, changeOrders, tombstones);

  const share = () => {
    setMessage(null);
    shareLedgerPdf(project, changeOrders, tombstones, settings, today).catch((e: unknown) => setMessage(e instanceof Error ? e.message : 'The PDF could not be made.'));
  };

  const header = (
    <ProjectHeader summary={summary} message={message} onDismiss={() => setMessage(null)} onShare={share}
      onEdit={() => router.push({ pathname: '/project-form', params: { id: project.id } })} />
  );

  const empty = (
    <Body muted>
      No change orders yet. Write one when the scope, price or schedule changes. Numbers are assigned in order and never reused.
    </Body>
  );

  return (
    <ListScreen<LedgerRow>
      data={rows}
      keyExtractor={(r) => (r.kind === 'co' ? r.co.id : `deleted-${r.number}`)}
      header={header}
      empty={empty}
      renderItem={(r) => <LedgerLine row={r} currency={c} onPress={(coId) => router.push({ pathname: '/co/[id]', params: { id: coId } })} />}
      footer={<Button label={`New change order (${formatCoNumber(project.nextNumber)})`} onPress={() => router.push({ pathname: '/co-form', params: { projectId: project.id } })} />}
    />
  );
}

const styles = StyleSheet.create({
  caption: { fontFamily: fonts.mono, fontSize: 12, fontWeight: '700', letterSpacing: 1.4, marginBottom: 2 },
  rows: { marginTop: space.m },
  formula: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, marginTop: space.m },
});
