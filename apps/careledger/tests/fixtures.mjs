import * as d from '../src/domain/index.ts';

export const TODAY = '2026-12-05';

export function makeCtx(on = TODAY) {
  let n = 0;
  return { on, id: () => `id${++n}` };
}

export const recipient = { id: 'r1', name: 'Mum' };
export const settings = { currency: 'USD', setupDone: true };

export const fields = {
  recipientId: 'r1', provider: 'Lakeside Clinic', serviceDate: '2026-11-10', receivedDate: '2026-11-28',
  billedMinor: 48000, askedMinor: 21050, dueDate: '2026-12-20',
};

export const statement = { billedMinor: 48000, allowedMinor: 30000, planPaidMinor: 24000, shareMinor: 6000 };

export function received(over = {}, ctx = makeCtx()) {
  return { ...d.newBill({ id: 'b1', ...fields }, ctx), ...over };
}

export function matched(ctx = makeCtx()) {
  return d.applyStatement(received({}, ctx), statement, ctx);
}

export function questioned(ctx = makeCtx()) {
  return d.advance(matched(ctx), 'question', {}, ctx);
}

export function appealing(ctx = makeCtx()) {
  return d.advance(questioned(ctx), 'appealPrep', {}, ctx);
}

export const payment = { amount: '60.00', date: '2026-12-06', method: 'check', note: 'Check 1042' };

export function fullData() {
  const ctx = makeCtx();
  const paid = d.advance(matched(ctx), 'pay', {}, ctx);
  const done = d.advance(paid, 'paid', { payment: { date: '2026-12-06', amountMinor: 6000, method: 'check', note: '' } }, ctx);
  const appeal = { ...d.advance(d.advance(questioned(ctx), 'appealPrep', {}, ctx), 'appealSent', {}, ctx), id: 'b2', provider: 'City Lab' };
  const appealRenamed = { ...appeal, events: appeal.events.map((e, i) => ({ ...e, id: `x${i}` })), steps: appeal.steps.map((s, i) => ({ ...s, id: `s${i}` })) };
  return {
    settings,
    recipients: [recipient],
    bills: [done, appealRenamed],
    expenses: [{ id: 'e1', recipientId: 'r1', date: '2026-12-02', category: 'pharmacy', amountMinor: 1299, paidBy: 'Sam', note: '=cmd' }],
    tasks: [d.newTask({ id: 't1', title: 'Call plan', dueDate: '2026-12-09', repeat: 'weekly' })],
  };
}
