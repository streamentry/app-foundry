/* eslint-disable @typescript-eslint/no-require-imports -- EAS Metadata loads this file with require() (CommonJS). */
// App Store listing for EAS Metadata (`eas metadata:push`). Review contact name and phone come from env vars.
const { appleMetadata } = require('../../scripts/apple-store-metadata.cjs');

module.exports = appleMetadata({
  "dir": __dirname,
  "slug": "beadmark",
  "name": "BeadMark",
  "title": "BeadMark: Weld Inspection Log",
  "subtitle": "Welder continuity & QC tickets",
  free: true,
  reminders: true,
  "categories": [
    "PRODUCTIVITY",
    "BUSINESS"
  ],
  "promoText": "Stamp each weld ACCEPT or REJECT and see which welders are still inside their process continuity window, worked out from your own log.",
  "keywords": [
    "welding",
    "inspector",
    "visual",
    "defect",
    "reject",
    "wps",
    "qa",
    "quality",
    "project",
    "joint",
    "report",
    "record",
    "fabrication",
    "pipe"
  ],
  "tryIt": "tap Add welder, enter a stamp ID and name, tap Add process, then tap Log inspection, add a project when asked, enter a joint ID and tap ACCEPT. The welder's continuity bar restarts from that ticket's date.",
  "description": "BeadMark is a weld visual inspection log for inspectors and QC leads. Each inspection is a ticket that ends with a large ACCEPT or REJECT stamp, and each welder's process continuity is worked out from those tickets.\n\n• Log an inspection in seconds: project, joint ID, welder, process, position, WPS reference, date and result\n• On REJECT, choose a defect type from your own editable list and add a note\n• A continuity board shows welders closest to a lapse first, with days left for each qualified process\n• Set the continuity window in days to match your own procedure; rejected welds still count as process use\n• Logged tickets are permanent. Fix a mistake by logging a correction that references the original\n• Project views with reject rate and CSV export\n• Optional local reminders before a window ends\n• No account. Your records stay on your device.\n\nBeadMark is free.\n\nBeadMark is a personal record keeper and does simple date arithmetic on what you enter. It does not contain or apply any code or standard, does not decide whether a weld or a welder is acceptable or qualified, and is not a certification record. Follow your own procedure and your inspection authority.",
  "purpose": "BeadMark is a weld visual-inspection log. Each inspection is a ticket ending in an ACCEPT or REJECT stamp, and each welder's process continuity is worked out from those tickets, so a QC lead knows who is still in continuity without a paper binder.",
  "audience": "welding inspectors and fabrication-shop QC leads.",
  "regulated": "not applicable. BeadMark records the inspector's own findings; it does not certify welders or welds, issue qualifications or include third-party standards text.",
});
