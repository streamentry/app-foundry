import { readFileSync } from 'node:fs';

const committed = JSON.parse(readFileSync(new URL('../src/data/contact.json', import.meta.url), 'utf8')).supportEmail;
const email = (process.env.PUBLIC_SUPPORT_EMAIL || committed)?.trim();

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error(
    'Refusing production deploy. Set PUBLIC_SUPPORT_EMAIL to the verified public privacy and support contact first.',
  );
  process.exit(1);
}
