/**
 * Audience collections: each app belongs to exactly one. A collection page explains how to choose an app for that
 * audience and lists its apps, so search and answer engines can see the site's topical structure.
 */
export interface Collection {
  slug: string;
  /** Short name for navigation and breadcrumbs. */
  name: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  /** What to look for when choosing an app for this audience. Each item is a short criterion and a reason. */
  criteria: { label: string; text: string }[];
  apps: string[];
}

export const collections: Collection[] = [
  {
    slug: 'everyday',
    name: 'Everyday life',
    title: 'Offline apps for everyday life: sudoku, flashcards, budgets',
    description:
      'Free iPhone apps that work with no internet: ad-free sudoku, offline flashcards, a meditation timer, an expense tracker, a watering reminder and a unit converter.',
    h1: 'Everyday apps that work with no signal and show no ads',
    intro:
      'Small tools for daily habits: a puzzle on the train, flashcards before a test, a few quiet minutes, a spending log, a watering reminder. Each one opens straight to the task, keeps what you enter on your phone and works in airplane mode.',
    criteria: [
      {
        label: 'Works in airplane mode',
        text: 'The core task should start, save and reopen with Wi-Fi and cellular off, not just show cached screens.',
      },
      {
        label: 'No ads or account',
        text: 'Nothing should stand between opening the app and doing the job: no sign-in wall, interstitials or upsell on launch.',
      },
      {
        label: 'Your data stays put',
        text: 'Check the privacy label. A simple tool has no reason to upload what you type.',
      },
      {
        label: 'Readable and accessible',
        text: 'Look for system text sizes, dark mode and screen reader labels, not just a pretty screenshot.',
      },
    ],
    apps: [
      'gridwell',
      'flipdeck',
      'spendbook',
      'stillbell',
      'leafcue',
      'swapscale',
      'deskbreak',
      'scalerota',
      'skeinlot',
      'borderbook',
      'patchyard',
    ],
  },
  {
    slug: 'family-and-care',
    name: 'Family and care',
    title: 'Private family care apps: bills, school plans, lab results',
    description:
      'Offline iPhone apps for caregivers and parents: medical bills and appeals, IEP meetings, lab results and shared care handovers. No account, no cloud.',
    h1: 'Care records that stay on your phone, not in someone else’s cloud',
    intro:
      'Caring for someone means keeping track of bills, meetings, results and handovers, often across months. These apps keep those records in one place on your own device, with no account and no upload, and they never give medical, legal or financial advice.',
    criteria: [
      {
        label: 'Private by design',
        text: 'Sensitive family records belong on your device. Prefer apps with no account, no ads and no sync you did not ask for.',
      },
      {
        label: 'Dates and evidence',
        text: 'A good record keeps the date, who was involved and what was decided, so you can answer questions later.',
      },
      {
        label: 'Export when you need it',
        text: 'You should be able to hand a summary to a professional without retyping it.',
      },
      {
        label: 'No advice dressed as fact',
        text: 'A record keeper should store what you enter and never claim to diagnose, judge eligibility or replace a professional.',
      },
    ],
    apps: ['careledger', 'iepbinder', 'labtrend', 'parentlog'],
  },
  {
    slug: 'owners',
    name: 'Home, boat, RV and aircraft owners',
    title: 'Maintenance log apps for homes, boats, RVs and aircraft',
    description:
      'Offline maintenance logs for owners: septic and well service, boats by engine hours, RVs by miles and generator hours, aircraft by tach hours.',
    h1: 'Maintenance logs for the things you own and look after',
    intro:
      'A septic tank, a boat engine, a motorhome and a light aircraft all need service on their own clock: months, miles or hours. These logs keep each service, reading and due date on your phone, with intervals you set yourself, so you can see what is due next and show a buyer the history.',
    criteria: [
      {
        label: 'Your own intervals',
        text: 'Every machine and manual differs. The app should use the interval you set, in months, miles or hours, and show whichever comes first.',
      },
      {
        label: 'Honest meter readings',
        text: 'Odometer and hour-meter readings should not be able to go backwards without you confirming a replacement.',
      },
      {
        label: 'History you can hand over',
        text: 'A full service history adds value at sale time. Look for an export a buyer or surveyor can read.',
      },
      {
        label: 'Works where you are',
        text: 'Boats, RVs and rural properties often have no signal. The log must work offline.',
      },
    ],
    apps: ['acrefolio', 'hullledger', 'rigatlas', 'taillog', 'zoneflag'],
  },
  {
    slug: 'field-service',
    name: 'Trades and field service',
    title: 'Offline field service apps: logs, readings and inspections',
    description:
      'Offline field apps for electricians, welders, HVAC techs, elevator mechanics, fire inspectors, restoration crews, kitchens and vehicle inspectors.',
    h1: 'Field logs and calculators that work on site, with no signal',
    intro:
      'Basements, plant rooms, roofs and lift shafts rarely have signal. These apps let a technician record readings, inspections and calculations on the spot, keep them on the phone, and produce a record or report afterwards. They are record keepers and calculators: they never certify compliance.',
    criteria: [
      {
        label: 'Fast entry on site',
        text: 'Big controls and steppers beat free-text forms when you are wearing gloves or standing on a ladder.',
      },
      {
        label: 'Shows the working',
        text: 'A calculator should show inputs and steps so you can check the result, not just print a number.',
      },
      {
        label: 'A record someone can read',
        text: 'Readings and findings should turn into a dated PDF or CSV a client, supervisor or inspector can use.',
      },
      {
        label: 'No false compliance claims',
        text: 'Codes and standards vary. A trustworthy app records what you found and leaves the judgment to you.',
      },
    ],
    apps: [
      'ampbench',
      'arraytag',
      'crateback',
      'coreturn',
      'cutweigh',
      'beadmark',
      'coilnote',
      'coldhold',
      'pricerung',
      'furrowlot',
      'hatchpar',
      'hireshot',
      'drytrace',
      'flarecheck',
      'hoistlog',
      'shelfdue',
      'liftsheet',
    ],
  },
  {
    slug: 'contractors',
    name: 'Contractors and quotes',
    title: 'Estimate, quote and change order apps for contractors',
    description:
      'Offline apps for remodelers, cabinet makers, painters, roofers and cleaners: estimates, quotes, invoices, change orders and visit logs, with PDFs.',
    h1: 'Quotes, change orders and visit records for small contractors',
    intro:
      'Small contracting jobs are won and lost on paperwork: a clear estimate, a signed change, proof of the visit. These apps turn measurements and line items into documents on the phone, on site, without a subscription to a full job-management suite.',
    criteria: [
      {
        label: 'Measure to price',
        text: 'The app should go from your measurements and your own rates to a priced document without retyping.',
      },
      {
        label: 'Your prices, not a database',
        text: 'Local rates vary. Use your own costs and markups rather than generic averages.',
      },
      {
        label: 'A PDF the client accepts',
        text: 'The output should be a clean document you can send from the job site.',
      },
      {
        label: 'Approvals on record',
        text: 'Changes and visits should carry a date and, where it matters, a client sign-off.',
      },
    ],
    apps: ['bidwalk', 'cabquote', 'changeslip', 'paintbid', 'pitchsquare', 'sweepproof', 'boltrun'],
  },
  {
    slug: 'professionals',
    name: 'Professionals and sole traders',
    title: 'Apps for CPE credits, therapy units and a sole-trader cash book',
    description:
      'Offline record keepers for professionals: IT certification renewals and CPE credits, therapy unit timing with 8-minute math, and a sole-trader cash book.',
    h1: 'Small record keepers for the paperwork around your work',
    intro:
      'Certifications, billable units and the cash book are the admin that surrounds a professional’s real work. These apps keep that admin quick, private and on your phone. They record and calculate what you enter; they do not replace an accountant, a billing system or your certification body.',
    criteria: [
      {
        label: 'Numbers you can check',
        text: 'Credits, units and totals should show how they were reached.',
      },
      {
        label: 'Built around deadlines',
        text: 'The app should show what is due and how much is left before a cycle or period ends.',
      },
      {
        label: 'Export for the real system',
        text: 'Look for a CSV or summary you can hand to your employer, issuer or accountant.',
      },
      {
        label: 'Private records',
        text: 'Client and income details belong on your device, not in an ad network.',
      },
    ],
    apps: ['certoak', 'unitminute', 'sololedger', 'wingcall'],
  },
];

export const collectionBySlug = (slug: string): Collection | undefined =>
  collections.find((c) => c.slug === slug);
export const collectionOf = (appId: string): Collection | undefined =>
  collections.find((c) => c.apps.includes(appId));
