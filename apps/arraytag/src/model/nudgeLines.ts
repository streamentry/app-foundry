export type NudgeKind = 'gaps' | 'unsent' | 'copy';
export type NudgeLine = { readonly title: string; readonly body: string };

/**
 * Written by hand in the voice of DESIGN.md. {open}: what is open on one roof, {days}: how long it was left, {modules} and
 * {serials}: counted from the user's own maps. No job is named, because a job is often called after an address.
 */
export const LINES: Readonly<Record<NudgeKind, readonly NudgeLine[]>> = {
  gaps: [
    { title: 'Glass without a name', body: 'One roof has {open}. You left it {days} ago.' },
    {
      title: 'Before the stickers go in the bin',
      body: '{open}. The labels may still be in the van.',
    },
    { title: 'A roof is still open', body: '{open}. The map shows where.' },
    { title: 'Put down in a hurry?', body: 'One map was left {days} ago with {open}.' },
    {
      title: 'Easier now than from a ladder',
      body: '{open}. In a few years that means lifting glass.',
    },
    { title: 'The ridge is not the finish', body: 'One job still has {open}.' },
    { title: 'Loose end, second fix', body: '{open} on a roof nobody touched for {days}.' },
  ],
  unsent: [
    {
      title: 'Mapped, and nobody told',
      body: '{modules}, nothing to check. The finished map is only on this phone.',
    },
    {
      title: 'The office has not seen it',
      body: 'A finished map with {modules} is waiting to be handed over.',
    },
    {
      title: 'Done is not delivered',
      body: '{modules} mapped and checked. The PDF is under Hand over.',
    },
    {
      title: 'For whoever goes up next',
      body: 'A technician will want this map one day. It has {modules}.',
    },
    {
      title: 'A good map, well hidden',
      body: '{modules} on it, and no finished copy anywhere else.',
    },
    {
      title: 'One job to close',
      body: '{modules}, all in place. Hand the map over and it is off your list.',
    },
  ],
  copy: [
    {
      title: 'If this phone goes off a roof',
      body: '{serials} go with it. They are in no backup.',
    },
    { title: 'You carry spare clamps', body: '{serials} have no spare. A backup file is one.' },
    { title: 'Water, gravity, gloves', body: 'Three ways to lose a phone, and {serials} with it.' },
    { title: 'One copy is no copy', body: '{serials} are on this phone and in no backup yet.' },
    {
      title: 'Something for the ride home',
      body: '{serials} without a backup. The button is in Settings.',
    },
    { title: 'Phones fall', body: 'Maps do not have to. {serials} are waiting for a backup.' },
  ],
};
