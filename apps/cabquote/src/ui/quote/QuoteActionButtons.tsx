import { router } from 'expo-router';
import { formatQuoteLabel, type Quote } from '../../domain/index.ts';
import { Button, SectionLabel } from '../components';
import type { useQuoteActions } from './useQuoteActions';

type Actions = ReturnType<typeof useQuoteActions>;

/** The one dominant action for the quote's current state. It sits in the pinned total bar. */
export function PrimaryQuoteAction({ quote, actions }: { quote: Quote; actions: Actions }) {
  const label = formatQuoteLabel(quote.number);
  switch (quote.status) {
    case 'draft':
      return <Button icon="share" label="Send quote" accessibilityLabel={`Send ${label}`} onPress={actions.send} disabled={actions.busy || quote.lines.length === 0} />;
    case 'sent':
      return <Button icon="done" label="Record acceptance" onPress={() => router.push({ pathname: '/accept-form', params: { id: quote.id } })} />;
    case 'accepted':
      return <Button icon="receipt" label="Make invoice" accessibilityLabel={`Make an invoice from ${label}`} onPress={actions.makeInvoice} disabled={actions.busy} />;
    case 'invoiced':
      return <Button icon="receipt" label="View invoice" onPress={() => quote.invoiceId && router.push(`/invoice/${quote.invoiceId}`)} />;
    default:
      return <Button icon="add" label="Copy quote" accessibilityLabel={`Copy ${label} as a new quote`} onPress={actions.copy} disabled={actions.busy} />;
  }
}

/** Quiet and destructive actions below the content. Only the ones that make sense for the status are shown. */
export function MoreQuoteActions({ quote, actions }: { quote: Quote; actions: Actions }) {
  const label = formatQuoteLabel(quote.number);
  const { status } = quote;
  const canCopy = status === 'sent' || status === 'accepted' || status === 'invoiced';
  const canVoid = status === 'sent' || status === 'accepted' || status === 'declined';
  return (
    <>
      <SectionLabel icon="more">More</SectionLabel>
      {status === 'sent' ? <Button kind="quiet" icon="close" label="Mark declined" accessibilityLabel={`Mark ${label} as declined`} onPress={actions.decline} /> : null}
      {canCopy ? <Button kind="quiet" icon="add" label="Copy quote" accessibilityLabel={`Copy ${label} as a new quote`} onPress={actions.copy} disabled={actions.busy} /> : null}
      {status === 'draft' ? <Button kind="danger" icon="delete" label="Delete draft" accessibilityLabel={`Delete draft ${label}`} onPress={actions.remove} disabled={actions.busy} /> : null}
      {canVoid ? (
        <Button kind="danger" icon="void" label="Void quote" accessibilityLabel={`Void ${label} with a reason`}
          onPress={() => router.push({ pathname: '/void-form', params: { kind: 'quote', id: quote.id } })} />
      ) : null}
    </>
  );
}
