import { assertDateKey, isWeekdayMask } from './dates.ts';
import type { Area, Site, Task } from './types.ts';
import { cleanId, cleanInt, cleanNullableInt, cleanText } from './validate.ts';

const PHONE_PATTERN = /^[0-9+()\-. ]{0,30}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_NAME = 80;
export const STARTER_AREAS: readonly string[] = [
  'Entry',
  'Restrooms',
  'Kitchen',
  'Floors',
  'Trash',
  'Windows',
  'Other',
];

export function makeSite(input: Site): Site {
  const weekdays = input.weekdays;
  if (!isWeekdayMask(weekdays)) throw new RangeError('Expected weekdays must be a 7-bit mask');
  const windowStart = cleanNullableInt(input.windowStart, 'Window start', 0, 1439);
  const windowEnd = cleanNullableInt(input.windowEnd, 'Window end', 0, 1439);
  if ((windowStart === null) !== (windowEnd === null))
    throw new RangeError('Set both window times or neither');
  if (windowStart !== null && windowStart === windowEnd)
    throw new RangeError('Window start and end must differ');
  const phone = cleanText(input.contactPhone, 'Phone', 30);
  if (!PHONE_PATTERN.test(phone))
    throw new RangeError('Phone may only contain digits and + ( ) - .');
  const email = cleanText(input.contactEmail, 'Email', 120);
  if (email !== '' && !EMAIL_PATTERN.test(email))
    throw new RangeError('Email address looks incomplete');
  return {
    id: cleanId(input.id, 'Site id'),
    name: cleanText(input.name, 'Site name', MAX_NAME, true),
    address: cleanText(input.address, 'Address', 200),
    contactName: cleanText(input.contactName, 'Contact name', MAX_NAME),
    contactPhone: phone,
    contactEmail: email,
    weekdays,
    windowStart,
    windowEnd,
    startDate: assertDateKey(input.startDate, 'Start date'),
  };
}

export function makeArea(input: Area): Area {
  return {
    id: cleanId(input.id, 'Area id'),
    siteId: cleanId(input.siteId, 'Site id'),
    name: cleanText(input.name, 'Area name', MAX_NAME, true),
    position: cleanInt(input.position, 'Position', 0, 10_000),
  };
}

export function makeTask(input: Task): Task {
  return {
    id: cleanId(input.id, 'Task id'),
    siteId: cleanId(input.siteId, 'Site id'),
    areaId: cleanId(input.areaId, 'Area id'),
    name: cleanText(input.name, 'Task name', 120, true),
    position: cleanInt(input.position, 'Position', 0, 10_000),
  };
}

/** Next free position at the end of a list. */
export const nextPosition = (items: readonly { readonly position: number }[]): number =>
  items.reduce((max, i) => Math.max(max, i.position + 1), 0);

/** Areas then tasks in checklist order, for a site. */
export function orderedChecklist(
  siteId: string,
  areas: readonly Area[],
  tasks: readonly Task[],
): readonly { readonly area: Area; readonly tasks: readonly Task[] }[] {
  return areas
    .filter((a) => a.siteId === siteId)
    .slice()
    .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name))
    .map((area) => ({
      area,
      tasks: tasks
        .filter((t) => t.areaId === area.id)
        .slice()
        .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name)),
    }));
}

/** True when the site's name, address or contact matches a picker search. Empty query matches every site. */
export function siteMatchesQuery(site: Site, query: string): boolean {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return true;
  if (
    [site.name, site.address, site.contactName, site.contactPhone].some((field) =>
      field.toLocaleLowerCase().includes(needle),
    )
  )
    return true;
  const digits = needle.replace(/\D/g, '');
  return digits.length >= 3 && site.contactPhone.replace(/\D/g, '').includes(digits);
}

/** Expected-window label parts as 24h "HH:MM", for tests and fallbacks. Screens use the device locale. */
export const minutesToClock = (m: number): string =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
