/**
 * Acrefolio palette: land-survey notebook. Moss ink on field paper, clay for "due soon",
 * brick for "overdue". Status is always also written in words, never colour alone.
 */
export interface AcrePalette {
  readonly canvas: string;
  readonly paper: string;
  readonly ink: string;
  readonly muted: string;
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly overdue: string;
  readonly soon: string;
  readonly scheduled: string;
  readonly statusTint: string;
}

export const LIGHT: AcrePalette = {
  canvas: '#EFEADB',
  paper: '#FBF8F0',
  ink: '#1E2A1C',
  muted: '#55604F',
  rule: '#CFC6AE',
  accent: '#355E32',
  onAccent: '#FFFFFF',
  overdue: '#A1321F',
  soon: '#8A4F12',
  scheduled: '#355E32',
  statusTint: '#E6DFC9',
};

export const DARK: AcrePalette = {
  canvas: '#11150F',
  paper: '#1B2117',
  ink: '#ECEFE3',
  muted: '#B2BAA6',
  rule: '#3A4434',
  accent: '#9CCB8F',
  onAccent: '#10170E',
  overdue: '#FF9A85',
  soon: '#F1B872',
  scheduled: '#9CCB8F',
  statusTint: '#262E21',
};
