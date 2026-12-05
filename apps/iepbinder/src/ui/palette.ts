/**
 * IEPBinder palette: cool paper and binder navy with three tab tints. Status colours are always paired with a word
 * and a symbol. Every text/background pair is contrast tested in tests/palette.test.mjs.
 */
export interface BinderPalette {
  readonly canvas: string;
  readonly panel: string;
  readonly well: string;
  readonly ink: string;
  readonly muted: string;
  /** Hairlines and rules (decorative, not text). */
  readonly rule: string;
  readonly accent: string;
  readonly onAccent: string;
  readonly done: string;
  readonly dueSoon: string;
  readonly overdue: string;
  readonly closed: string;
  /** Tab backgrounds. Ink text sits on them. */
  readonly tabMeetings: string;
  readonly tabIncidents: string;
  readonly tabClaims: string;
}

export const LIGHT: BinderPalette = {
  canvas: '#EEF0F6', panel: '#FFFFFF', well: '#DFE3EE', ink: '#141826', muted: '#464E63', rule: '#CCD2E0',
  accent: '#26407A', onAccent: '#FFFFFF', done: '#1E6B3A', dueSoon: '#8A5A00', overdue: '#AE2328', closed: '#5E6670',
  tabMeetings: '#DCE6FA', tabIncidents: '#FBE3D6', tabClaims: '#DDF0E2',
};

export const DARK: BinderPalette = {
  canvas: '#0F121B', panel: '#171B27', well: '#212737', ink: '#ECEFF7', muted: '#A8B0C6', rule: '#2E3548',
  accent: '#A9BEF5', onAccent: '#0D1A3D', done: '#7FD19A', dueSoon: '#F0C070', overdue: '#FF9C9C', closed: '#A8B0B8',
  tabMeetings: '#24314F', tabIncidents: '#4A2E22', tabClaims: '#1F3A2A',
};
