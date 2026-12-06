import type { IconName } from '@foundry/icons';
import type { BinderPalette, TabId } from '../theme';

export interface TabSpec { readonly id: TabId; readonly label: string; readonly icon: IconName }

export const TABS: readonly TabSpec[] = [
  { id: 'overview', label: 'Overview', icon: 'document' },
  { id: 'meetings', label: 'Meetings', icon: 'people' },
  { id: 'incidents', label: 'Incidents', icon: 'warning' },
  { id: 'claims', label: 'Claims', icon: 'receipt' },
];

export function tabTint(p: BinderPalette, id: TabId): string {
  switch (id) {
    case 'overview': return p.well;
    case 'meetings': return p.tabMeetings;
    case 'incidents': return p.tabIncidents;
    case 'claims': return p.tabClaims;
  }
}
