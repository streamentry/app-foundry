import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import { advanceBill, removeChecklistStep, toggleChecklistStep } from '../../data/repository';
import { canTransition, moveMessage, oneWayConfirm, type Bill, type BillState } from '../../domain/index.ts';
import { useApp } from '../../state/AppState';
import { confirm } from '../confirm';
import { hapticSuccess } from '../haptics';
import { useRunner } from '../useRunner';

/** Everything a bill screen can do. Each action runs once at a time and is checked again against the stored bill. */
export function useBillActions(bill: Bill | undefined) {
  const { refresh, today } = useApp();
  const runner = useRunner();
  const { run } = runner;

  const move = (to: BillState) => void run(async () => {
    if (!bill || !canTransition(bill.state, to)) return null;
    const ask = oneWayConfirm(to);
    if (ask && !(await confirm(ask.title, ask.message, ask.action, false))) return null;
    await advanceBill(bill.id, to, {}, today);
    AccessibilityInfo.announceForAccessibility(moveMessage(to));
    hapticSuccess();
    await refresh();
    return null;
  });

  const toggleStep = (stepId: string) => void run(async () => {
    if (!bill) return null;
    await toggleChecklistStep(bill.id, stepId);
    await refresh();
    return null;
  });

  const removeStep = (stepId: string) => void run(async () => {
    const step = bill?.steps.find((s) => s.id === stepId);
    if (!bill || !step) return null;
    if (!(await confirm('Delete this step?', `"${step.title}" will be removed from the checklist.`, 'Delete'))) return null;
    await removeChecklistStep(bill.id, stepId);
    await refresh();
    return null;
  });

  const open = (pathname: '/statement-form' | '/payment-form' | '/outcome-form' | '/void-form') => {
    if (bill) router.push({ pathname, params: { billId: bill.id } });
  };

  return { ...runner, move, toggleStep, removeStep, open };
}
