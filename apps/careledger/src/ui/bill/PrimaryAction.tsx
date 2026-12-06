import { Button } from '../components';
import type { Bill } from '../../domain/index.ts';
import type { useBillActions } from './useBillActions';

type Actions = ReturnType<typeof useBillActions>;

/** One dominant action for the bill's state, plus at most one quiet alternative. Paid, closed and void bills have none. */
export function PrimaryAction({ bill, actions }: { bill: Bill; actions: Actions }) {
  const { busy, move, open } = actions;
  switch (bill.state) {
    case 'received':
      return <Button icon="document" label="Add statement" accessibilityLabel="Type in the plan's statement" onPress={() => open('/statement-form')} disabled={busy} />;
    case 'matched':
      return (
        <>
          <Button icon="money" label="Plan to pay" accessibilityLabel="Mark this bill as one to pay" onPress={() => move('pay')} disabled={busy} />
          <Button kind="quiet" icon="warning" label="Ask why" accessibilityLabel="Mark this bill as having a question" onPress={() => move('question')} disabled={busy} />
        </>
      );
    case 'pay':
      return (
        <>
          <Button icon="ok" label="Record payment" accessibilityLabel="Record the payment and mark the bill paid" onPress={() => open('/payment-form')} disabled={busy} />
          <Button kind="quiet" icon="warning" label="Ask why" accessibilityLabel="Mark this bill as having a question" onPress={() => move('question')} disabled={busy} />
        </>
      );
    case 'question':
      return (
        <>
          <Button icon="list" label="Start appeal" accessibilityLabel="Start the appeal checklist" onPress={() => move('appealPrep')} disabled={busy} />
          <Button kind="quiet" icon="money" label="Plan to pay" accessibilityLabel="Mark this bill as one to pay" onPress={() => move('pay')} disabled={busy} />
        </>
      );
    case 'appealPrep':
      return <Button icon="share" label="Mark sent" accessibilityLabel="Mark the appeal as sent" onPress={() => move('appealSent')} disabled={busy} />;
    case 'appealSent':
      return <Button icon="certificate" label="Record outcome" accessibilityLabel="Record the plan's decision" onPress={() => open('/outcome-form')} disabled={busy} />;
    case 'decided':
      return <Button icon="done" label="Close bill" accessibilityLabel="Close this bill" onPress={() => move('closed')} disabled={busy} />;
    default:
      return null;
  }
}
