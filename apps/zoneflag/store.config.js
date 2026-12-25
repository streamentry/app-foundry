/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata reads this file with require(). */
// Listing for the App Store. A draft: pushed nowhere, and there are no screenshots yet because no build has run.
// App Privacy, entered by hand: Data Not Linked to You: Identifiers (Device ID) and Usage Data (Product Interaction),
// purpose Analytics, no tracking. The same two stand in app.json.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'zoneflag',
  name: 'Zoneflag',
  free: true,
  automaticRelease: true,
  reminders: true,
  title: 'Zoneflag: Sprinkler Zone Map',
  subtitle: 'Heads and valves on your photo',
  categories: ['UTILITIES', 'LIFESTYLE'],
  promoText:
    'Turn on a station, walk the yard, tap your photo wherever a head comes up. Six stations later you have the map that nobody left you when you bought the house.',
  keywords: [
    'irrigation',
    'valve',
    'box',
    'finder',
    'head',
    'lawn',
    'yard',
    'controller',
    'station',
    'repair',
    'winterize',
    'offline',
  ],
  tryIt:
    'no sprinklers are needed. Tap Add view, leave the sketch grid as it is and tap Save view. Tap Add station 1, then Walk 1. Tap the grid three times: each tap drops a flag. The arrow at the top takes the last one back. Tap Done. The page after the walk offers nudges once; either answer is fine. Tap Back to yard, tap a flag, choose Leaking, then Mark fixed, Nozzle replaced and Save repair. Back on the yard tap Part, name it, enter "Garage corner" with 14 ft 3 in and "Driveway edge" with 6 ft, and tap Save card: tapping its plate on the picture shows the two-tape drawing. Chart shares the one-page PDF. Settings has the backup, both CSV files, restore and the nudge switches. The camera is asked for only after Take photo.',
  purpose:
    "Zoneflag records an existing in-ground sprinkler system on the owner's own photo or on a sketch grid: which controller station waters what, where each head stands, how to find buried valve boxes again with two tape measurements, and what was repaired. It prints a sheet for the controller door. It does not control any device.",
  audience:
    'homeowners with an in-ground sprinkler system and any controller, including those who have just taken over a yard that somebody else piped.',
  services:
    'Only our own anonymous usage statistics, described at the end of this answer. No account, login, map service, advertising, AI service or payment processor. Nudges are local notifications, asked for only after the first finished walk test or when the user turns them on in Settings, and each kind can be switched off there. The system review prompt may appear after repeat use.',
  regulated:
    'not applicable. The app stores what the owner writes down. It gives no advice on wiring, backflow rules, water use or when to winterize.',
  description:
    'Somebody buried pipes under your lawn, wrote "zone 4" on nothing at all, and moved away.\n\nZoneflag is a bundle of marking flags for your phone. Take a picture of the front yard. Turn on station 1. Tap the picture wherever a head comes up. Station 2, the same again. The flags carry the number of the station, each in a color and shape of its own.\n\nNEXT SPRING\nWalk it again. Last year\'s flags stand there hollow, and each one you tap fills up. Whatever stays hollow did not come up, and Zoneflag asks whether to mark it.\n\nTHE BOX UNDER THE GRASS\nMeasure from two things that will not move: 14 ft 3 in from the garage corner, 6 ft from the driveway edge. The card draws both tapes, and where they cross you dig. Works for valve boxes, the main shut-off, the backflow preventer and wire splices. Feet and inches down to a sixteenth, or meters.\n\nINSIDE THE CONTROLLER DOOR\nOne printed page: number, what it waters, how many heads of which kind, the run time as you noted it. Every picture prints with its flags too.\n\nWHEN SOMETHING BREAKS\nMark the head as leaking, blocked, tilted or not popping up. The mark stays on its flag until you write down the repair, with part and cost if you like.\n\nTHREE SHORT LISTS\nStart-up, mid-season, winterizing. You pick the dates. Zoneflag does not know your weather and does not pretend to.\n\nWHAT IT IS NOT\nNo remote control for your controller, no satellite map, no pipe drawing, no sharing between phones. A photo has perspective, so distances come from your tape and never from the picture.\n\nNo signal at the back fence is fine. There is no account and there are no ads, and all of it is free. Pictures and notes stay on your phone until you share them or make a backup. Anonymous usage statistics (app opens, session length, feature counts, never what you enter) go to our own server unless you turn them off in Settings.',
});
