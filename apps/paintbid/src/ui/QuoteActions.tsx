import { router } from 'expo-router';
import { deleteDraftQuote, duplicateQuote, saveQuote } from '../data/repository';
import { quoteLabel, sendQuote, type Quote, type Settings } from '../domain/index.ts';
import { shareQuotePdf, textQuoteSummary } from '../services/report';
import { Button, SectionLabel } from './components';
import { ask } from './dialogs';
import { hapticSuccess } from './haptics';
import type { useRunner } from './useRunner';

type Run = ReturnType<typeof useRunner>['run'];

export interface ActionContext { quote: Quote; settings: Settings; today: string; refresh: () => Promise<void>; run: Run }

export type BarAction = { readonly label: string; readonly icon: 'add' | 'save' | 'share' | 'card'; readonly onPress: () => void } | null;

const open = (mode: 'accept' | 'decline' | 'void', id: string) => router.push({ pathname: '/decision', params: { id, mode } });

/** The handlers behind every quote action, shared by the pinned bar and the action list. */
export function quoteHandlers({ quote, settings, today, refresh, run }: ActionContext) {
  return {
    send: () => void run(async () => {
      if (!(await ask(`Mark ${quoteLabel(quote)} as sent?`, 'The quote becomes read-only. To change it later, duplicate it.', 'Mark sent', false))) return null;
      await saveQuote(sendQuote(quote, today));
      hapticSuccess();
      await refresh();
      return null;
    }),
    duplicate: () => void run(async () => {
      const copy = await duplicateQuote(quote.id, settings, today);
      hapticSuccess();
      await refresh();
      router.replace({ pathname: '/quote/[id]', params: { id: copy.id } });
      return null;
    }),
    remove: () => void run(async () => {
      if (!(await ask(`Delete ${quoteLabel(quote)}?`, 'The draft is removed. Its number is skipped and never reused.', 'Delete'))) return null;
      await deleteDraftQuote(quote.id, today);
      await refresh();
      router.back();
      return null;
    }),
    sharePdf: () => void run(async () => { await shareQuotePdf(quote, settings); return null; }),
    text: () => void run(async () => { await textQuoteSummary(quote, settings); return null; }),
  };
}

/** The one dominant action for the quote's status. A draft with no rooms shows it in the empty state instead. */
export function barAction(ctx: ActionContext): BarAction {
  const { quote } = ctx;
  const h = quoteHandlers(ctx);
  switch (quote.status) {
    case 'draft': return quote.rooms.length > 0
      ? { label: 'Add room', icon: 'add', onPress: () => router.push({ pathname: '/room-form', params: { quoteId: quote.id } }) } : null;
    case 'sent': return { label: 'Record accepted', icon: 'save', onPress: () => open('accept', quote.id) };
    case 'accepted': return { label: 'Share PDF', icon: 'share', onPress: h.sharePdf };
    default: return { label: 'Duplicate', icon: 'card', onPress: h.duplicate };
  }
}

/** Secondary actions for the quote's status. */
export function QuoteActions(ctx: ActionContext) {
  const { quote } = ctx;
  const h = quoteHandlers(ctx);
  const { status } = quote;
  return (
    <>
      <SectionLabel>Actions</SectionLabel>
      {status === 'draft' ? <Button kind="quiet" label="Send quote" icon="share" accessibilityLabel="Mark quote as sent" onPress={h.send} /> : null}
      {status !== 'accepted' ? <Button kind="quiet" label="Share PDF" icon="document" accessibilityLabel="Share quote as PDF" onPress={h.sharePdf} /> : null}
      <Button kind="quiet" label="Text summary" icon="message" accessibilityLabel="Text a summary to the customer" onPress={h.text} />
      {status === 'sent' ? <Button kind="quiet" label="Record declined" icon="refuse" onPress={() => open('decline', quote.id)} /> : null}
      {status === 'accepted' || status === 'sent' || status === 'draft' ? <Button kind="quiet" label="Duplicate" icon="card" accessibilityLabel="Duplicate as a new draft" onPress={h.duplicate} /> : null}
      {status === 'draft' || status === 'sent' || status === 'declined' ? <Button kind="danger" label="Void quote" icon="void" onPress={() => open('void', quote.id)} /> : null}
      {status === 'draft' ? <Button kind="danger" label="Delete draft" icon="delete" onPress={h.remove} /> : null}
    </>
  );
}
