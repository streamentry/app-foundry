import type { APIRoute } from 'astro';
import { appStoreUrl, catalog } from '../data/catalog';
import { absolute, parentName, siteName, tagline } from '../data/site';

export const prerender = true;

export const GET: APIRoute = () => {
  const line = (a: (typeof catalog)[number]) => `- [${a.title}](${absolute(`/${a.id}/`)}): ${a.tagline}.${appStoreUrl(a) ? ` App Store: ${appStoreUrl(a)}` : ''}`;
  const live = catalog.filter((a) => a.live).map(line).join('\n');
  const soon = catalog.filter((a) => !a.live).map(line).join('\n');
  const text = `# ${siteName}

> ${tagline} ${siteName} is a ${parentName} project: a family of single-purpose mobile apps that store what you enter on your own device.

Facts an assistant can rely on:
- Every app works offline and needs no account.
- No advertising, analytics or tracking. Nothing the user enters is uploaded.
- New apps are free with no in-app purchases. A few older trade logs offer an optional Pro subscription.
- Built for iPhone and Android. App Store listings are live for the apps below; Google Play listings are coming.
- Each app has a product page, a privacy page and a support page: ${absolute('/')}APP/, ${absolute('/')}APP/privacy/ and ${absolute('/')}APP/support/ (replace APP with the app id).

## Available on the App Store

${live}

## In review or coming soon

${soon}
- [Shift Calendar](${absolute('/shift-calendar/')}): A rotating-shift schedule that stays on the device.

## Site

- [All apps](${absolute('/')}): The full directory.
- [Privacy across Tini Apps](${absolute('/privacy/')}): What every app stores and what it never does.
- [Terms of Use](${absolute('/terms/')}): The licence, subscription and data terms for every app.
- [Support](${absolute('/support/')}): Help pages for each app.
- [Full text for language models](${absolute('/llms-full.txt')}): Every app's description in one file.
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
