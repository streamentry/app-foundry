/**
 * Editable starting points offered when an aircraft is added. They are not requirements: the owner confirms
 * every interval with their mechanic and with the rules that apply to them.
 */
export interface StarterItem {
  readonly key: string;
  readonly name: string;
  readonly intervalTenths: number | null;
  readonly intervalMonths: number | null;
  readonly endOfMonth: boolean;
}

export const STARTER_CAPTION = 'starter — confirm intervals with your mechanic and regulations';

export const STARTER_ITEMS: readonly StarterItem[] = [
  { key: 'annual', name: 'Annual inspection', intervalTenths: null, intervalMonths: 12, endOfMonth: true },
  { key: 'oil', name: 'Oil change', intervalTenths: 500, intervalMonths: null, endOfMonth: false },
  { key: 'elt', name: 'ELT battery', intervalTenths: null, intervalMonths: null, endOfMonth: false },
  { key: 'transponder', name: 'Transponder check', intervalTenths: null, intervalMonths: 24, endOfMonth: true },
  { key: 'pitot', name: 'Pitot-static check', intervalTenths: null, intervalMonths: 24, endOfMonth: true },
];
