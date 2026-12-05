import { useMemo } from 'react';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { formatQuoteLabel, jobStatus, quoteTotals, type Quote } from '../../src/domain/index.ts';
import { shareQuotePdf } from '../../src/services/report';
import { useApp } from '../../src/state/AppState';
import { Banner, Body, Button, IconButton, Screen, SectionLabel } from '../../src/ui/components';
import { money } from '../../src/ui/format';
import { MoreQuoteActions, PrimaryQuoteAction } from '../../src/ui/quote/QuoteActionButtons';
import { LinesSection } from '../../src/ui/quote/LinesSection';
import { PaymentsSection } from '../../src/ui/quote/PaymentsSection';
import { QuoteHeader } from '../../src/ui/quote/QuoteHeader';
import { AcceptancePanel, VoidPanel } from '../../src/ui/quote/RecordPanels';
import { startVisitTimer } from '../../src/ui/quote/startTimer';
import { TimerSection } from '../../src/ui/quote/TimerSection';
import { TotalsBlock } from '../../src/ui/quote/TotalsBlock';
import { useQuoteActions } from '../../src/ui/quote/useQuoteActions';
import { TotalBar } from '../../src/ui/TotalBar';
import { useRunner } from '../../src/ui/useRunner';

function QuoteMissing() {
  return (
    <Screen>
      <Body>This quote is no longer in your records.</Body>
      <Button kind="quiet" icon="close" label="Close" onPress={() => router.back()} />
    </Screen>
  );
}

export default function QuoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const app = useApp();
  const { records, refresh } = app;
  const quote: Quote | undefined = records.quotes.find((q) => q.id === id);
  const customer = records.customers.find((c) => c.id === quote?.customerId);
  const invoice = records.invoices.find((i) => i.quoteId === id);
  const payments = useMemo(() => records.payments.filter((p) => p.quoteId === id), [records.payments, id]);
  const actions = useQuoteActions(quote, customer);
  const sharer = useRunner();

  if (!quote) return <QuoteMissing />;
  const currency = records.settings.currency;
  const totals = quoteTotals(quote);
  const status = jobStatus(quote, invoice, records.payments);
  const draft = quote.status === 'draft';
  const holdsMoney = quote.status === 'accepted' || quote.status === 'invoiced';
  const label = formatQuoteLabel(quote.number);
  const message = actions.message ?? sharer.message;

  const summary = totals.discountMinor > 0 || quote.taxBps > 0
    ? `${money(totals.subtotalMinor, currency)}${totals.discountMinor > 0 ? ` - ${money(totals.discountMinor, currency)}` : ''}${quote.taxBps > 0 ? ` + ${money(totals.taxMinor, currency)} tax` : ''}`
    : `${quote.lines.length} ${quote.lines.length === 1 ? 'line' : 'lines'}`;

  return (
    <Screen footerPanel footer={<TotalBar totalMinor={totals.totalMinor} currency={currency} summary={summary} action={<PrimaryQuoteAction quote={quote} actions={actions} />} />}>
      <Stack.Screen
        options={{
          title: label,
          headerRight: draft || !customer ? undefined : () => (
            <IconButton icon="share" well={false} label={`Share ${label} as PDF`} onPress={() => void sharer.run(async () => { await shareQuotePdf(quote, customer, records.settings, label); return null; })} />
          ),
        }}
      />
      <QuoteHeader quote={quote} customer={customer} status={status} />
      {message ? <Banner tone={message.tone} text={message.text} onDismiss={() => { actions.setMessage(null); sharer.setMessage(null); }} /> : null}
      {quote.voided ? <VoidPanel voided={quote.voided} what="Quote" /> : null}
      <LinesSection quoteId={quote.id} lines={quote.lines} items={records.priceItems} currency={currency} editable={draft} onQuickAdd={actions.quickAdd} busy={actions.busy} />
      <TotalsBlock totals={totals} taxBps={quote.taxBps} currency={currency} onEdit={draft ? () => router.push({ pathname: '/quote-details', params: { id: quote.id } }) : undefined} />
      {quote.notes ? <><SectionLabel icon="note">Notes</SectionLabel><Body>{quote.notes}</Body></> : null}
      {quote.acceptance ? <AcceptancePanel acceptance={quote.acceptance} /> : null}
      {holdsMoney ? (
        <PaymentsSection
          title="Deposits"
          payments={payments.filter((p) => p.kind === 'deposit')}
          currency={currency}
          recordLabel={quote.status === 'accepted' ? 'Record deposit' : undefined}
          recordHint="Records a deposit you received. The app does not move money."
          onRecord={() => router.push({ pathname: '/payment-form', params: { quoteId: quote.id, kind: 'deposit' } })}
          canRemove={quote.status === 'accepted'}
          onChanged={refresh}
        />
      ) : null}
      {draft ? <TimerSection quote={quote} timer={app.timer} otherQuote={records.quotes.find((q) => q.id === app.timer?.quoteId)} onStart={() => startVisitTimer(app.startTimer, quote.id)} /> : null}
      <MoreQuoteActions quote={quote} actions={actions} />
      <Body muted>Quotes are records of figures you enter. Tax is a rate you enter.</Body>
    </Screen>
  );
}
