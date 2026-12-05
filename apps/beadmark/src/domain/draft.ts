import { daysBetween, type DateKey } from './dates.ts';
import { makeTicket } from './records.ts';
import type { WelderContinuity } from './continuity.ts';
import type { Dataset, Process, Result, Ticket } from './types.ts';

/** The values behind the Log inspection form. Strings stay strings until the ticket is built. */
export interface Draft {
  readonly projectId: string | null;
  readonly jointId: string;
  readonly welderId: string | null;
  readonly process: Process | null;
  readonly position: string;
  readonly wps: string;
  readonly date: DateKey;
  readonly defectId: string | null;
  readonly note: string;
}

/** The welder's process with the soonest lapse, so the most urgent one is pre-selected. */
export function defaultProcessFor(welderId: string | null, board: readonly WelderContinuity[]): Process | null {
  const item = board.find((b) => b.welder.id === welderId);
  return item?.processes[0]?.qualification.process ?? null;
}

function newest(tickets: readonly Ticket[]): Ticket | undefined {
  return [...tickets].sort((a, b) => b.loggedAt.localeCompare(a.loggedAt))[0];
}

/**
 * Starting values. A correction copies the original ticket so only the wrong field needs changing.
 * Otherwise the project, position and WPS reference carry over from the most recent ticket to save typing.
 */
export function initialDraft(
  data: Dataset, board: readonly WelderContinuity[], today: DateKey,
  opts: { welderId?: string; projectId?: string; original?: Ticket },
): Draft {
  const { original } = opts;
  if (original) {
    const defect = data.defectTypes.find((d) => d.label === original.defect);
    return {
      projectId: original.projectId, jointId: original.jointId, welderId: original.welderId, process: original.process,
      position: original.position, wps: original.wps, date: original.date, defectId: defect?.id ?? null, note: original.note,
    };
  }
  const last = newest(data.tickets);
  const welderId = opts.welderId ?? null;
  return {
    projectId: opts.projectId ?? last?.projectId ?? data.projects[0]?.id ?? null,
    jointId: '',
    welderId,
    process: defaultProcessFor(welderId, board),
    position: last?.position ?? '',
    wps: last?.wps ?? '',
    date: today,
    defectId: null,
    note: '',
  };
}

/** Turns the draft into a validated ticket for the chosen result. Throws a RangeError with a plain message. */
export function draftToTicket(
  draft: Draft, result: Result, data: Dataset,
  ctx: { id: string; today: DateKey; loggedAt: string; correctsId: string | null },
): Ticket {
  if (!draft.projectId) throw new RangeError('Choose a project');
  if (!draft.welderId) throw new RangeError('Choose a welder');
  if (!draft.process) throw new RangeError('Choose the welding process');
  if (daysBetween(ctx.today, draft.date) > 0) throw new RangeError('The inspection date cannot be in the future');
  let defect = '';
  if (result === 'REJECT') {
    const type = data.defectTypes.find((d) => d.id === draft.defectId);
    if (!type) throw new RangeError('Choose a defect type before rejecting');
    defect = type.label;
  }
  return makeTicket({
    id: ctx.id, projectId: draft.projectId, jointId: draft.jointId, date: draft.date, welderId: draft.welderId,
    process: draft.process, position: draft.position, wps: draft.wps, result, defect, note: draft.note,
    correctsId: ctx.correctsId, loggedAt: ctx.loggedAt,
  });
}
