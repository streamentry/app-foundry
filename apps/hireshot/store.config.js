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
    'use a device with a camera. Tap New hire, type "Trailer" and "Millbrook", untick all views but Front and Rear, and tap Start pictures. Tap Continue and allow the camera. Take a picture of any object; the app moves on to Rear by itself. Take that one and tap Finish. The page of the hire shows two pairs with an empty place for each return picture, and once asks about nudges; either answer is fine. Tap Start return: the first picture now lies over the live view. Line it up, take it, then tap Skip on the second view, choose Too dark and tap Skip view. Tap Finish. Tap a pair and then Flip, and hold the picture to see the other one. Share report makes a PDF. The gear on the first page opens Settings with backup, restore, CSV export and the nudges.',
  purpose:
    'Hireshot is for people who hire equipment and have to give it back. It takes the same set of pictures when the equipment goes out and when it comes back, puts each two side by side, and makes a PDF of them. It also keeps the return time and whether a deposit is still open.',
  audience: 'people and small crews who hire machines, trailers, tools or camera equipment.',
  services:
    'One: our own server for the statistics described in the next sentences. Pictures, names and notes are never sent there. There is no sign-in, no advertising, no AI service and no payment processor. The camera is used only on the walk-round page and asked for there. Nudges are local notifications, asked about after the first finished walk-round; each kind has its own switch in Settings. After several finished returns on different days the system may show its rating prompt on the first page.',
  regulated:
    "not applicable. The app keeps the user's own pictures and notes. It does not judge damage, handles no payments, gives no legal advice, and says on every report that its contents have not been independently verified.",
  description:
    'The excavator goes back on Friday. Was that dent there on Monday? The answer is somewhere in your camera roll, between a birthday and a parking ticket.\n\nHireshot takes the pictures twice, from the same places, and keeps them together.\n\nGOING OUT\nWalk once round the machine: front, left, rear, right, controls, hour meter, fuel gauge, and the damage that is there already. One thumb on the shutter; the next view comes up by itself. Take views out of the list or add your own.\n\nCOMING BACK\nThe first picture lies over the camera as a ghost. Move until the two agree, then take the second. You choose how strong the ghost is, or switch it off. The app counts how many views are still to match. If you cannot get to one, skip it with a reason.\n\nTHE PAIR\nEvery view stands there twice, out and back. Look at them side by side, or hold the picture to flip between the two. Mark what changed and add a note.\n\nON PAPER\nOne PDF for each hire, with all pairs, the times from your phone, meter and fuel readings, and your notes. Send it to the hire desk, or keep it.\n\nTHE DEPOSIT\nA returned hire stays open until you enter what came back.\n\nNO SIGNAL NEEDED\nPictures are stored on your phone, made smaller to save space. Nothing has to be uploaded and there is no account. A backup file takes everything to another phone.\n\nWHAT IT DOES NOT DO\nIt does not find damage by itself, has no video and no signatures, and does not sync between phones. The report is your own record from this phone; nobody has verified it.\n\nFree, with no advertising. Sends anonymous usage statistics (app opens, session length, feature counts) to our own server to count monthly active installs. Not linked to you, not used for tracking. Turn it off in Settings.\n\nEnglish only for now.',
});
