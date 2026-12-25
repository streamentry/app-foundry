/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require(). */
// Hireshot's App Store listing (en-US). A draft: nothing has been sent to a store, and no screen has been compared with
// it. App Privacy is entered by hand (docs/TELEMETRY.md): Data Not Linked to You: Usage Data (Product Interaction) and
// Identifiers (Device ID), purpose Analytics. Data Used to Track You: none.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  dir: __dirname,
  slug: 'hireshot',
  name: 'Hireshot',
  free: true,
  reminders: true,
  // Goes live by itself once approved (owner, 2026-12-23).
  automaticRelease: true,
  title: 'Hireshot: Rental Return Photos',
  subtitle: 'Equipment hire, before & after',
  categories: ['BUSINESS', 'PRODUCTIVITY'],
  promoText:
    'Photograph the digger before it leaves the yard. When it goes back, the first picture lies over the camera as a ghost, so the second is taken from the same spot.',
  keywords: [
    'inspection',
    'tool hire',
    'excavator',
    'trailer',
    'damage',
    'deposit',
    'condition',
    'checklist',
    'offline',
    'pdf',
  ],
  tryIt:
    'use a device with a camera. Tap New hire, type "Trailer" and "Millbrook", untick all views but Front and Rear, and tap Start pictures. Tap Continue and allow the camera. Take a picture of any object; the app moves on to Rear by itself. Take that one and tap Finish. The page of the hire shows two pairs with an empty place for each return picture, and offers nudges once; Nudge me and the cross are both fine. Tap Start return: the first picture now lies over the live view. Line it up, take it, then tap Skip on the second view, choose Too dark and tap Skip view. Tap Finish. Tap a pair and then Flip, and hold the picture to see the other one. Share report makes a PDF. The gear on the first page opens Settings with backup, restore, CSV export and the times for nudges.',
  purpose:
    'Hireshot is for people who hire equipment and have to give it back. It takes the same set of pictures when the equipment goes out and when it comes back, puts each two side by side, and makes a PDF of them. It also keeps the return time and whether a deposit is still open.',
  audience: 'people and small crews who hire machines, trailers, tools or camera equipment.',
  services:
    'Pictures, names, sums and notes stay on the device; the app has no upload and no sign-in, shows no advertising, and uses neither an AI service nor a payment processor. The only thing it talks to is our own statistics server, see the end of this answer. Camera: requested by the walk-round page, at the first walk-round, and used nowhere else. Notifications: local ones, offered on the page of a hire once its walk-round is finished and requested only after a tap on Nudge me; Settings can set each kind to Never. Rating prompt: the system one, on the first page, after several finished returns on different days.',
  regulated:
    "not applicable. The app keeps the user's own pictures and notes. It does not judge damage, handles no payments, gives no legal advice, and says on every report that its contents have not been independently verified.",
  description:
    'The excavator goes back on Friday. Was that dent there on Monday? The answer is somewhere in your camera roll, between a birthday and a parking ticket.\n\nHireshot takes every picture twice. Once in the yard, before you sign for the thing. Once when you bring it back, from the same spot, because the first picture lies faintly over the camera and you move until the two agree.\n\nSay you hire a trailer. You walk round it once: front, left, rear, right, and the split board that was split before you came. One thumb on the shutter, and the next view comes up by itself. On a machine there is also the cab, the hour meter and the fuel gauge, with a line for the reading. Drop the views you do not need and add the ones you do.\n\nThree days later you start the return. The app counts down the views that still wait for their second picture. The ghost can be strong, faint or off. Somebody parked against the left side? Skip that view and say why.\n\nThen look at the pairs. Side by side, or in one frame that jumps between then and now while you hold it. If something changed, mark it and write down what.\n\nWant to hand it over on paper? One PDF holds all pairs of a hire with the times from your phone, the readings and your notes. Was there a deposit? The hire stays open until you have written down what came back.\n\nAll this works in a yard without signal. Your pictures are kept on your phone, reduced in size, and a backup file carries them to the next one. There is no account.\n\nPlease expect no more than that: Hireshot does not look for damage itself, records no video, collects no signatures and does not share a hire between phones. A report is your own record from your own phone, and nobody has verified it.\n\nThe app is free and carries no advertising. It sends anonymous usage statistics (app opens, session length, feature counts) to our own server to count monthly active installs. They are not linked to you and not used for tracking, and a switch in Settings turns them off. The language is English for now.',
});
