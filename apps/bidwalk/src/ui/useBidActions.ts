import { useRef } from 'react';
import { LayoutAnimation, Alert } from 'react-native';
import { router } from 'expo-router';
import { moveRoom, presentBid, type Bid } from '../domain/index.ts';
import { shareBidPdf, shareSelectionsPdf } from '../services/report';
import { useRecords } from '../state/AppState';
import { hapticSelection, hapticSuccess } from './haptics';
import { useReduceMotion } from './motion';
import { useRunner } from './useRunner';

/** Everything the bid screen can do to a bid. Each action confirms first when it cannot be undone. */
export function useBidActions(bid: Bid) {
  const { commit, removeDraft, settings, today } = useRecords();
  const reduce = useReduceMotion();
  const runner = useRunner();
  const { run } = runner;

  const moving = useRef(false);
  /** Ignores taps while a reorder is saving, so a second tap never works from a stale order. */
  const move = (roomId: string, delta: -1 | 1) => {
    if (moving.current || runner.busy) return;
    moving.current = true;
    void run(async () => {
      try {
        if (!reduce) LayoutAnimation.configureNext({ duration: 140, update: { type: LayoutAnimation.Types.easeInEaseOut } });
        await commit(moveRoom(bid, roomId, delta));
        hapticSelection();
        return null;
      } finally {
        moving.current = false;
      }
    });
  };

  const present = () => Alert.alert('Mark as presented?', 'Once presented you can record the answer. You can still edit rooms and lines until it is accepted.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Present', onPress: () => void run(async () => { await commit(presentBid(bid, today)); hapticSuccess(); return null; }) },
  ]);

  const deleteDraft = () => Alert.alert('Delete this draft?', `${bid.title} and its rooms will be removed. Its number is kept on record and never reused.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Delete', style: 'destructive', onPress: () => void run(async () => { await removeDraft(bid.id); router.back(); return null; }) },
  ]);

  const share = () => Alert.alert('Share as PDF', 'Choose what to share.', [
    { text: 'Bid', onPress: () => void run(async () => { await shareBidPdf(bid, settings); return null; }) },
    { text: 'Selections', onPress: () => void run(async () => { await shareSelectionsPdf(bid, settings); return null; }) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  return { ...runner, move, present, deleteDraft, share };
}
