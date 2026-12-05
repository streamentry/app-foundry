import { useCallback, useRef } from 'react';
import { Alert, Linking } from 'react-native';
import { router } from 'expo-router';
import { copyQuote, createInvoice, deleteDraft, saveQuote } from '../../data/repository';
import {
  addLine, declineQuote, formatInvoiceLabel, formatQuoteLabel, markSent, quoteSmsText, quoteTotals, type Customer, type Line, type Quote,
} from '../../domain/index.ts';
import { shareQuotePdf } from '../../services/report';
import { useApp } from '../../state/AppState';
import { confirm } from '../confirm';
import { money } from '../format';
import { hapticSuccess } from '../haptics';
import { useRunner } from '../useRunner';
import { smsUrl } from './sms';

/** Everything a person can do from the quote screen, each with its own confirmation where it matters. */
export function useQuoteActions(quote: Quote | undefined, customer: Customer | undefined) {
  const { records, today, refresh, timer, clearTimer } = useApp();
  const { message, setMessage, busy, run } = useRunner();
  const { settings, counters } = records;

  const save = useCallback(async (next: Quote) => {
    await saveQuote(next);
    await refresh();
  }, [refresh]);

  const addingRef = useRef(false);
  const quickAdd = useCallback((line: Line) => {
    if (!quote || busy || addingRef.current) return;
    addingRef.current = true;
    void run(async () => {
      await save(addLine(quote, line));
      return null;
    }).finally(() => { addingRef.current = false; });
  }, [quote, busy, run, save]);

  /** The share sheet resolves even when dismissed, so ask before the quote becomes read-only. */
  const finishSend = useCallback(async (q: Quote): Promise<string | null> => {
    const label = formatQuoteLabel(q.number);
    if (!(await confirm('Mark as sent?', `${label} becomes read-only once it is marked sent.`, 'Mark sent', false, 'Not yet'))) {
      return `${label} is still a draft.`;
    }
    await save(markSent(q, today));
    hapticSuccess();
    return null;
  }, [save, today]);

  const send = useCallback(() => {
    if (!quote || !customer) return;
    const total = money(quoteTotals(quote).totalMinor, settings.currency);
    const sendPdf = () => run(async () => {
      markSent(quote, today);
      await shareQuotePdf(quote, customer, settings, formatQuoteLabel(quote.number));
      return finishSend(quote);
    });
    const sendText = () => run(async () => {
      markSent(quote, today);
      await Linking.openURL(smsUrl(customer.phone, quoteSmsText(quote, customer, settings)));
      return finishSend(quote);
    });
    const buttons = [
      { text: 'Share PDF', onPress: () => void sendPdf() },
      ...(customer.phone ? [{ text: 'Text customer', onPress: () => void sendText() }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ];
    Alert.alert(`Send ${formatQuoteLabel(quote.number)}?`, `Total ${total}. The quote becomes read-only once it is sent. To change it later, make a copy.`, buttons);
  }, [quote, customer, settings, today, run, finishSend]);

  const decline = useCallback(() => {
    if (!quote) return;
    void run(async () => {
      if (!(await confirm('Mark as declined?', `${formatQuoteLabel(quote.number)} will be marked declined today.`, 'Decline'))) return null;
      await save(declineQuote(quote, today));
      return null;
    });
  }, [quote, run, save, today]);

  const remove = useCallback(() => {
    if (!quote) return;
    void run(async () => {
      const label = formatQuoteLabel(quote.number);
      if (!(await confirm(`Delete draft ${label}?`, `The draft and its lines are removed. The number ${label} is skipped and never reused.`, 'Delete'))) return null;
      await deleteDraft(quote.id, today);
      if (timer?.quoteId === quote.id) await clearTimer();
      await refresh();
      router.back();
      return null;
    });
  }, [quote, run, today, timer, clearTimer, refresh]);

  const copy = useCallback(() => {
    if (!quote) return;
    void run(async () => {
      const id = await copyQuote(quote.id, today);
      hapticSuccess();
      await refresh();
      router.replace(`/quote/${id}`);
      return null;
    });
  }, [quote, run, today, refresh]);

  const makeInvoice = useCallback(() => {
    if (!quote) return;
    void run(async () => {
      const next = formatInvoiceLabel(settings.invoicePrefix, counters.nextInvoice);
      const total = money(quoteTotals(quote).totalMinor, settings.currency);
      const ok = await confirm(`Create ${next}?`, `${total}. The invoice is a snapshot of this quote: its lines and total cannot be edited afterwards, and its number is never reused.`, 'Create', false);
      if (!ok) return null;
      const id = await createInvoice(quote.id, today);
      hapticSuccess();
      await refresh();
      router.replace(`/invoice/${id}`);
      return null;
    });
  }, [quote, run, settings, counters, today, refresh]);

  return { message, setMessage, busy, quickAdd, send, decline, remove, copy, makeInvoice };
}
