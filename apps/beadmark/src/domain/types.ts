import type { DateKey } from './dates.ts';

export const PROCESSES = ['SMAW', 'GMAW', 'FCAW', 'GTAW', 'SAW', 'OTHER'] as const;
export type Process = (typeof PROCESSES)[number];

export const PROCESS_LABELS: Readonly<Record<Process, string>> = {
  SMAW: 'SMAW', GMAW: 'GMAW', FCAW: 'FCAW', GTAW: 'GTAW', SAW: 'SAW', OTHER: 'Other',
};

export const RESULTS = ['ACCEPT', 'REJECT'] as const;
export type Result = (typeof RESULTS)[number];

/** Editable starting list. The user owns it from the first run; it is not a classification standard. */
export const STARTER_DEFECTS: readonly DefectType[] = [
  { id: 'df_porosity', label: 'Porosity' },
  { id: 'df_undercut', label: 'Undercut' },
  { id: 'df_crack', label: 'Crack' },
  { id: 'df_fusion', label: 'Incomplete fusion' },
  { id: 'df_overlap', label: 'Overlap' },
  { id: 'df_spatter', label: 'Spatter' },
  { id: 'df_profile', label: 'Profile' },
  { id: 'df_other', label: 'Other' },
];

export const DEFAULT_WINDOW_DAYS = 180;
export const DEFAULT_LEAD_DAYS = 30;
export const MAX_WINDOW_DAYS = 3650;
export const MAX_LEAD_DAYS = 365;

export const MAX_STAMP = 20;
export const MAX_NAME = 80;
export const MAX_SHORT = 60;
export const MAX_NOTE = 500;

export interface Welder {
  readonly id: string;
  /** Welder stamp or ID as the user writes it, unique ignoring case. */
  readonly stamp: string;
  readonly name: string;
  readonly notes: string;
}

/** One qualified process for a welder. At most one per welder and process. */
export interface Qualification {
  readonly id: string;
  readonly welderId: string;
  readonly process: Process;
  /** Free text, e.g. "1G 2G". */
  readonly positions: string;
  readonly qualifiedOn: DateKey;
  readonly note: string;
}

export interface Project {
  readonly id: string;
  readonly name: string;
  readonly notes: string;
}

export interface DefectType {
  readonly id: string;
  readonly label: string;
}

/** An inspection ticket. Immutable once logged: a correction is a new ticket whose `correctsId` names the original. */
export interface Ticket {
  readonly id: string;
  readonly projectId: string;
  readonly jointId: string;
  readonly date: DateKey;
  readonly welderId: string;
  readonly process: Process;
  readonly position: string;
  readonly wps: string;
  readonly result: Result;
  /** Defect label as it was when the ticket was logged; empty for ACCEPT. */
  readonly defect: string;
  readonly note: string;
  readonly correctsId: string | null;
  /** ISO timestamp of when the ticket was logged. */
  readonly loggedAt: string;
}

export interface Settings {
  /** Continuity window in days, entered by the user. */
  readonly windowDays: number;
  /** Days before a lapse that count as "due soon" and when the reminder fires. */
  readonly leadDays: number;
}

export interface Dataset {
  readonly welders: readonly Welder[];
  readonly qualifications: readonly Qualification[];
  readonly projects: readonly Project[];
  readonly defectTypes: readonly DefectType[];
  readonly tickets: readonly Ticket[];
  readonly settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { windowDays: DEFAULT_WINDOW_DAYS, leadDays: DEFAULT_LEAD_DAYS };
