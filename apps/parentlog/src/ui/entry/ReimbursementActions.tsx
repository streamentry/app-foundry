import { setReimbursement } from '../../data/repository';
import { REIMBURSEMENT_LABELS, REIMBURSEMENT_NEXT, type ExpenseEntry, type Reimbursement } from '../../domain/index.ts';
import { Button, SectionLabel } from '../components';
import { confirm } from '../confirm';
import { hapticSuccess } from '../haptics';
import { REIMBURSEMENT_ICON } from '../status';

const VERB: Readonly<Record<Reimbursement, { label: string; ask: string; message: string }>> = {
  OWED: { label: 'Owed', ask: '', message: '' },
  REQUESTED: { label: 'Mark requested', ask: 'Mark as requested?', message: 'This records that you asked for the other parent share. Nothing is sent.' },
  SETTLED: { label: 'Mark settled', ask: 'Mark as settled?', message: 'A settled expense no longer counts in the balance, and its amount, payer and share are fixed.' },
  DISPUTED: { label: 'Mark disputed', ask: 'Mark as disputed?', message: 'It stays in the balance and is listed as disputed until it is settled or waived.' },
  WAIVED: { label: 'Mark waived', ask: 'Mark as waived?', message: 'A waived expense no longer counts in the balance, and its amount, payer and share are fixed.' },
};

/** Buttons for the steps the reimbursement machine allows from the current status. Each asks first and is recorded as a revision. */
export function ReimbursementActions({ entry, busy, run }: { entry: ExpenseEntry; busy: boolean; run: (task: () => Promise<string | null>) => Promise<void> }) {
  const next = REIMBURSEMENT_NEXT[entry.reimbursement];
  if (entry.withdrawn || next.length === 0) return null;
  const go = (to: Reimbursement) => void run(async () => {
    if (!(await confirm(VERB[to].ask, VERB[to].message, REIMBURSEMENT_LABELS[to], false))) return null;
    await setReimbursement(entry.id, to);
    hapticSuccess();
    return `Marked ${REIMBURSEMENT_LABELS[to].toLowerCase()}.`;
  });
  return (
    <>
      <SectionLabel icon="coins">Reimbursement</SectionLabel>
      {next.map((to) => (
        <Button
          key={to} kind="quiet" icon={REIMBURSEMENT_ICON[to]} label={VERB[to].label} accessibilityLabel={`${VERB[to].label} for this expense`}
          disabled={busy} onPress={() => go(to)}
        />
      ))}
    </>
  );
}
