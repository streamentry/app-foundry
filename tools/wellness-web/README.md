# RunLumi offline browser editions

Use Node 24. In this directory run `npm install`, `npm run build`, `npm test` and `node --test worker.test.cjs`. Standalone HTML and two unpacked MV3 extensions land in out/. The web adapter uses localStorage and no server. Run one copy per app. Opening a moved file or switching browsers can start a new history. Private browsing can discard local data. Export JSON before clearing data. Exports are readable records, with no import UI.

Browser pages only show reminders while visible. Background tabs can throttle timers. A desktop extension has its own separate storage, can send alerts with its tab closed while Chrome runs, and can be delayed by sleep or notification settings. Verify on the target machine. To test real extension scheduling set CHROMIUM to a full Chromium executable with unpacked extension support and run `node extensions.cjs`. Headless shell alone is insufficient. See SETUP.txt.

For native development use the individual Expo directories. The web tests exercise the same app UI and core state, with separate storage, safe area, notification and haptic adapters. They do not certify phone behavior.
