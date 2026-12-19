import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { router } from 'expo-router';
import { insertTicket } from '../data/repository';
import {
  appendTicket, dateKey, defaultProcessFor, draftToTicket, initialDraft, newId, supersededIds, type Draft, type Result, type Ticket,
} from '../domain';
import { review } from '../review';
import { useRecords } from '../state/AppState';
import { hapticSuccess } from './haptics';
import type { SetDraft } from './inspect-fields';
import { useReducedMotion } from './motion';

export type InspectParams = { welderId?: string; projectId?: string; corrects?: string };

export interface InspectForm {
  readonly draft: Draft;
  readonly set: SetDraft;
  readonly chooseWelder: (id: string) => void;
  readonly error: string | null;
  readonly clearError: () => void;
  readonly stamped: Result | null;
  readonly stamp: (result: Result) => Promise<void>;
  /** The ticket being corrected, when this is a correction. */
  readonly original: Ticket | undefined;
  /** True when a correction was asked for but the target is missing or already corrected. */
  readonly blocked: boolean;
}

/** State and actions behind the Log inspection screen. Saving stamps the ticket, then closes the screen. */
export function useInspectForm(params: InspectParams): InspectForm {
  const { data, board, today, refresh } = useRecords();
  const reduced = useReducedMotion();
  const original = params.corrects ? data.tickets.find((t) => t.id === params.corrects) : undefined;
  const blocked = Boolean(params.corrects) && (!original || supersededIds(data.tickets).has(original.id));
  const [draft, setDraft] = useState<Draft>(() => initialDraft(data, board, today, { welderId: params.welderId, projectId: params.projectId, original }));
  const [error, setError] = useState<string | null>(null);
  const [stamped, setStamped] = useState<Result | null>(null);

  // A project added from inside this flow (the "Add a project" step) arrives after the draft was made.
  const firstProjectId = data.projects[0]?.id ?? null;
  useEffect(() => {
    if (firstProjectId) setDraft((d) => (d.projectId ? d : { ...d, projectId: firstProjectId }));
  }, [firstProjectId]);

  useEffect(() => {
    if (!stamped) return undefined;
    AccessibilityInfo.announceForAccessibility(`Ticket stamped ${stamped}`);
    const timer = setTimeout(() => router.back(), reduced ? 500 : 900);
    return () => clearTimeout(timer);
  }, [stamped, reduced]);

  const stamp = async (result: Result) => {
    setError(null);
    try {
      const ticket = draftToTicket(draft, result, data, {
        id: newId('tk'), today: dateKey(new Date()), loggedAt: new Date().toISOString(), correctsId: original?.id ?? null,
      });
      appendTicket(data, ticket);
      await insertTicket(ticket);
      hapticSuccess();
      // A correction re-stamps an existing ticket; only a new inspection counts.
      if (!original) review.completed();
      await refresh();
      setStamped(result);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'This ticket could not be saved.');
    }
  };

  return {
    draft,
    set: (key, value) => {
      setError(null);
      setDraft((d) => ({ ...d, [key]: value }));
    },
    chooseWelder: (id) => setDraft((d) => ({ ...d, welderId: id, process: defaultProcessFor(id, board) ?? d.process })),
    error, clearError: () => setError(null), stamped, stamp, original, blocked,
  };
}
