/**
 * Fictional records for store screenshots. Built with the app's own constructors, so every record passes a restore,
 * and never written to SQLite. Dates are relative to `now`: four sites, weeks of closed visits, one missed day, two
 * issues, one visit in progress today. Only loaded in builds made with EXPO_PUBLIC_DEMO_SEED=1 (see demo.ts).
 */
import {
  addDays, dateKey, finishVisit, fromDateKey, hasWeekday, makeArea, makeSite, makeTask, setTaskResult, startVisit,
  weekdayOf, type Area, type Collections, type Site, type Task, type Visit,
} from './domain/index.ts';

/** The site shown on the site, report and history screenshots. */
export const DEMO_SITE_ID = 'demo-northgate';
/** The visit in progress today, shown on the visit screenshot. */
export const DEMO_VISIT_ID = 'demo-v-live';
export const DEMO_BUSINESS = 'Brightline Cleaning';

const HISTORY_DAYS = 42;
const MINUTE = 60_000;

interface SiteSpec {
  readonly id: string;
  readonly name: string;
  readonly address: string;
  readonly contactName: string;
  readonly phone: string;
  readonly email: string;
  /** Weekdays as offsets from today's weekday, so the screenshots look the same whatever day they are taken. */
  readonly offsets: readonly number[];
  readonly window: readonly [number, number] | null;
  readonly checklist: readonly (readonly [string, readonly string[]])[];
}

const OFFICE: SiteSpec['checklist'] = [
  ['Entry', ['Vacuum mats', 'Wipe glass doors']],
  ['Restrooms', ['Clean sinks and mirrors', 'Restock paper towels', 'Mop floor']],
  ['Kitchen', ['Wipe counters', 'Empty dishwasher']],
  ['Trash', ['Empty bins', 'Take out recycling']],
];

const SITES: readonly SiteSpec[] = [
  { id: DEMO_SITE_ID, name: 'Northgate Offices', address: '400 Northgate Ave, Suite 2', contactName: 'Dana Ruiz', phone: '+1 (555) 010-0142', email: 'dana@example.com', offsets: [0, 1, 2, 3, 4, 5], window: [18 * 60, 21 * 60], checklist: OFFICE },
  { id: 'demo-harbor', name: 'Harbor Family Clinic', address: '12 Pier Road', contactName: 'Sam Okafor', phone: '+1 (555) 010-0177', email: 'front.desk@example.com', offsets: [0, 1, 2, 3, 4, 5, 6], window: [19 * 60, 23 * 60], checklist: [
    ['Waiting room', ['Wipe chairs', 'Vacuum floor']],
    ['Exam rooms', ['Wipe counters', 'Empty bins', 'Mop floors']],
    ['Restrooms', ['Clean sinks', 'Restock soap']],
  ] },
  { id: 'demo-corner', name: 'Corner Pharmacy', address: '88 Market Street', contactName: 'Lee Park', phone: '+1 (555) 010-0123', email: '', offsets: [0, 2, 4], window: [21 * 60, 23 * 60], checklist: [
    ['Floors', ['Sweep aisles', 'Mop entrance']],
    ['Trash', ['Empty bins']],
  ] },
  { id: 'demo-maple', name: 'Maple Street Library', address: '5 Maple Street', contactName: 'Ava Brooks', phone: '+1 (555) 010-0164', email: '', offsets: [1, 3, 5], window: null, checklist: [
    ['Reading room', ['Dust shelves', 'Vacuum carpet']],
    ['Restrooms', ['Clean sinks', 'Restock paper towels']],
  ] },
];

/** Past days at Northgate with no visit (missed) and with a flagged issue, in days before today. */
const NORTHGATE_MISSED = 9;
const ISSUES: readonly { readonly site: string; readonly daysAgo: number; readonly task: string; readonly note: string }[] = [
  { site: DEMO_SITE_ID, daysAgo: 2, task: 'Restock paper towels', note: 'Dispenser jammed, told front desk' },
  { site: 'demo-harbor', daysAgo: 1, task: 'Mop floors', note: 'Leak under sink in room 2' },
];

function maskFor(today: string, offsets: readonly number[]): number {
  return offsets.reduce((mask, o) => mask | (1 << ((weekdayOf(today) + o) % 7)), 0);
}

function buildSite(spec: SiteSpec, today: string): { site: Site; areas: Area[]; tasks: Task[] } {
  const site = makeSite({
    id: spec.id, name: spec.name, address: spec.address, contactName: spec.contactName, contactPhone: spec.phone,
    contactEmail: spec.email, weekdays: maskFor(today, spec.offsets), windowStart: spec.window?.[0] ?? null,
    windowEnd: spec.window?.[1] ?? null, startDate: addDays(today, -HISTORY_DAYS),
  });
  const areas: Area[] = [];
  const tasks: Task[] = [];
  spec.checklist.forEach(([areaName, taskNames], ai) => {
    const area = makeArea({ id: `${spec.id}-a${ai}`, siteId: spec.id, name: areaName, position: ai });
    areas.push(area);
    taskNames.forEach((name, ti) => tasks.push(makeTask({ id: `${area.id}-t${ti}`, siteId: spec.id, areaId: area.id, name, position: ti })));
  });
  return { site, areas, tasks };
}

/** A closed visit on a past day, every task done except an issue on the listed days and a skip now and then. */
function pastVisit(spec: SiteSpec, areas: Area[], tasks: Task[], date: string, daysAgo: number): Visit {
  const start = fromDateKey(date);
  start.setHours(spec.window ? Math.floor(spec.window[0] / 60) : 9, (daysAgo * 7) % 50, 0, 0);
  const startedAt = start.getTime();
  let v = startVisit({ id: `demo-v-${spec.id}-${date}`, siteId: spec.id, areas, tasks, cleaner: daysAgo % 3 === 0 ? 'Rosa' : 'Marco', now: startedAt });
  const issue = ISSUES.find((i) => i.site === spec.id && i.daysAgo === daysAgo);
  for (const r of v.results) {
    if (issue && r.taskName === issue.task) v = setTaskResult(v, r.taskId, 'issue', { note: issue.note });
    else if (daysAgo % 11 === 4 && r.position === v.results.length - 1) v = setTaskResult(v, r.taskId, 'skipped', { skipReason: 'noAccess' });
    else v = setTaskResult(v, r.taskId, 'done');
  }
  const endedAt = startedAt + (38 + (daysAgo % 5) * 6) * MINUTE;
  return finishVisit(v, endedAt, endedAt);
}

/** Today: Northgate finished earlier, Harbor Clinic in progress with some tasks marked. */
function todayVisits(built: ReadonlyMap<string, { areas: Area[]; tasks: Task[] }>, now: number): Visit[] {
  const dayStart = fromDateKey(dateKey(now)).getTime();
  const north = built.get(DEMO_SITE_ID);
  const harbor = built.get('demo-harbor');
  if (!north || !harbor) return [];
  const doneStart = Math.max(dayStart, now - 150 * MINUTE);
  let done = startVisit({ id: 'demo-v-today', siteId: DEMO_SITE_ID, areas: north.areas, tasks: north.tasks, cleaner: 'Rosa', now: doneStart });
  for (const r of done.results) done = setTaskResult(done, r.taskId, 'done');
  done = finishVisit(done, Math.min(now, doneStart + 44 * MINUTE), now);
  let live = startVisit({ id: DEMO_VISIT_ID, siteId: 'demo-harbor', areas: harbor.areas, tasks: harbor.tasks, cleaner: 'Marco', now: Math.max(dayStart, now - 18 * MINUTE) });
  const [first, second, third] = live.results;
  if (first) live = setTaskResult(live, first.taskId, 'done');
  if (second) live = setTaskResult(live, second.taskId, 'done');
  if (third) live = setTaskResult(live, third.taskId, 'skipped', { skipReason: 'clientRequest' });
  return [done, live];
}

/** The whole demo collection for a given moment. Pure apart from reading `now`. */
export function demoCollections(now: number): Collections {
  const today = dateKey(now);
  const sites: Site[] = [];
  const areas: Area[] = [];
  const tasks: Task[] = [];
  const visits: Visit[] = [];
  const built = new Map<string, { areas: Area[]; tasks: Task[] }>();
  for (const spec of SITES) {
    const b = buildSite(spec, today);
    sites.push(b.site);
    areas.push(...b.areas);
    tasks.push(...b.tasks);
    built.set(spec.id, b);
    for (let daysAgo = HISTORY_DAYS; daysAgo >= 1; daysAgo -= 1) {
      const date = addDays(today, -daysAgo);
      if (!hasWeekday(b.site.weekdays, weekdayOf(date))) continue;
      if (spec.id === DEMO_SITE_ID && daysAgo === NORTHGATE_MISSED) continue;
      visits.push(pastVisit(spec, b.areas, b.tasks, date, daysAgo));
    }
  }
  visits.push(...todayVisits(built, now));
  return { sites, areas, tasks, visits };
}
