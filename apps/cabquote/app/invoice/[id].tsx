import { useMemo } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { balanceMinor, formatQuoteLabel, invoiceStatus, paidMinor } from '../../src/domain/index.ts';
import { shareInvoicePdf } from '../../src/services/report';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, IconButton, Row, Screen, SectionLabel } from '../../src/ui/components';
import { money } from '../../src/ui/format';
import { LinesSection } from '../../src/ui/quote/LinesSection';
import { PaymentsSection } from '../../src/ui/quote/PaymentsSection';
import { AcceptancePanel, VoidPanel } from '../../src/ui/quote/RecordPanels';
import { TotalsBlock } from '../../src/ui/quote/TotalsBlock';
import { InvoiceChip } from '../../src/ui/status';
import { RADIUS, space, useCabTheme } from '../../src/ui/theme';
import { TotalBar } from '../../src/ui/TotalBar';
import { useRunner } from '../../src/ui/useRunner';

export default function InvoiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { records, refresh } = useApp();
  const { p } = useCabTheme();
  const runner = useRunner();
  const invoice = records.invoices.find((i) => i.id === id);
  const quote = records.quotes.find((q) => q.id === invoice?.quoteId);
  const payments = useMemo(() => records.payments.filter((x) => x.quoteId === invoice?.quoteId), [records.payments, invoice?.quoteId]);

  if (!invoice) {
    return (
      <Screen>
        <Body>This invoice is no longer in your records.</Body>
        <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
      </Screen>
    );
  }

  const s = invoice.snapshot;
  const status = invoiceStatus(invoice, records.payments);
  const balance = invoice.voided ? 0 : balanceMinor(invoice, records.payments);
  const paid = paidMinor(records.payments, invoice.quoteId);
  const share = () => void runner.run(async () => { await shareInvoicePdf(invoice, records.payments); return null; });

  const primary = status === 'open' || status === 'partly'
    ? <Button icon="money" label="Record payment" accessibilityLabel={`Record a payment on ${invoice.label}`} onPress={() => router.push({ pathname: '/payment-form', params: { quoteId: invoice.quoteId, kind: 'payment' } })} />
    : <Button icon="share" label="Share PDF" accessibilityLabel={`Share ${invoice.label} as a PDF`} onPress={share} disabled={runner.busy} />;

  return (
    <Screen
      footerPanel
      footer={(
        <TotalBar
          label={invoice.voided ? 'Void' : 'Balance'}
          totalMinor={balance}
          currency={s.currency}
          summary={`Total ${money(s.totals.totalMinor, s.currency)} · Recorded ${money(paid, s.currency)}`}
          action={primary}
        />
      )}
    >
      <Stack.Screen
        options={{
          title: invoice.label,
          headerRight: () => <IconButton icon="share" well={false} label={`Share ${invoice.label} as PDF`} onPress={share} disabled={runner.busy} />,
        }}
      />
      <View style={[styles.card, { backgroundColor: p.panel, borderColor: p.rule }]}>
        <View style={[styles.disc, { backgroundColor: p.well }]}>
          <Icon name="receipt" size={26} color={p.accent} />
        </View>
        <View style={styles.idBlock}>
          <Text accessibilityRole="header" style={[styles.number, { color: p.ink }]}>{invoice.label}</Text>
          <InvoiceChip status={status} />
        </View>
      </View>
      <Text style={[styles.customer, { color: p.ink }]}>{s.customerName}</Text>
      {s.title || s.jobAddress ? <Body muted>{[s.title, s.jobAddress].filter(Boolean).join(' · ')}</Body> : null}
      {runner.message ? <Banner tone={runner.message.tone} text={runner.message.text} onDismiss={() => runner.setMessage(null)} /> : null}
      {invoice.voided ? <VoidPanel voided={invoice.voided} what="Invoice" /> : null}
      <LinesSection quoteId={invoice.quoteId} lines={s.lines} items={[]} currency={s.currency} editable={false} onQuickAdd={() => undefined} />
      <TotalsBlock totals={s.totals} taxBps={s.taxBps} currency={s.currency} />
      <PaymentsSection
        title="Deposits and payments"
        payments={payments}
        currency={s.currency}
        canRemove={!invoice.voided}
        onChanged={refresh}
      />
      <AcceptancePanel acceptance={s.acceptance} />
      {quote ? (
        <>
          <SectionLabel icon="link">From</SectionLabel>
          <Row icon="receipt" title={formatQuoteLabel(quote.number)} subtitle="Open the quote" onPress={() => router.push(`/quote/${quote.id}`)} accessibilityLabel={`Open quote ${formatQuoteLabel(quote.number)}`} />
        </>
      ) : null}
      {!invoice.voided ? (
        <Button kind="danger" icon="void" label="Void invoice" accessibilityLabel={`Void ${invoice.label} with a reason`} onPress={() => router.push({ pathname: '/void-form', params: { kind: 'invoice', id: invoice.id } })} />
      ) : null}
      <Body muted>This invoice is a snapshot. Its lines and total cannot be edited, and its number is never reused. Deposits and payments are records you entered.</Body>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: RADIUS.panel, padding: space.l, flexDirection: 'row', alignItems: 'center', gap: space.m, marginBottom: space.m },
  disc: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  idBlock: { flex: 1, gap: space.xs },
  number: { fontSize: 24, fontWeight: '700' },
  customer: { fontSize: 20, fontWeight: '600', marginBottom: space.xs },
});
