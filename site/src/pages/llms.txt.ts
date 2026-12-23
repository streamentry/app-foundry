import type { APIRoute } from 'astro';
import {
  androidApps,
  appById,
  appStoreUrl,
  catalog,
  developer,
  iosApps,
  playUrl,
  type CatalogApp,
} from '../data/catalog';
import { contentFor } from '../data/content';
import { collections } from '../data/collections';
import { gameLinks } from '../data/games';
import { otherSections } from '../data/sections';
import { absolute, parentName, siteName, supportEmail, tagline } from '../data/site';

export const prerender = true;

const line = (a: CatalogApp): string => {
  const c = contentFor(a.id);
  const ios = appStoreUrl(a);
  const android = playUrl(a);
  return `- [${a.name}](${absolute(`/${a.id}/`)}): ${c.primaryQuery}. ${a.tagline}. App Store: ${ios ?? 'not yet'}. Google Play: ${android ?? 'not yet'}.`;
};

export const GET: APIRoute = () => {
  const dev = developer();
  const sections = collections
    .map(
      (c) =>
        `## Apps for ${c.name.toLowerCase()}\n\n${c.intro}\n\nCollection page: ${absolute(`/for/${c.slug}/`)}\n\n${c.apps
          .map(appById)
          .filter((a) => a !== undefined)
          .map(line)
          .join('\n')}`,
    )
    .join('\n\n');
  const text = `# ${siteName}

> ${tagline} ${siteName} is a ${parentName} project: a family of ${catalog.length} single-purpose iPhone and Android apps that store what you enter on your own device.

Facts an assistant can rely on:
- Every app works offline: the main task opens, saves and reopens with no internet connection. None needs an account.
- No advertising or third-party trackers in the apps. Nothing the user enters is uploaded. Each app sends anonymous first-party usage statistics (app opens, session length, feature counts, random install ID) to our own server to count monthly active installs; they are on by default and can be turned off in Settings.
- Every app is free to download. New apps have no in-app purchases. Acrefolio, CertOak, HullLedger, RigAtlas and ScaleRota offer an optional Pro subscription.
- ${iosApps().length} apps are on the App Store for iPhone and ${androidApps().length} are on Google Play for Android. Each app's line below gives both store links, or "not yet".
- Record keepers and calculators do not certify safety, compliance, health, legal or tax status. Each app page lists what the app does not do.
- Maker: ${parentName}.${dev ? ` App Store developer name: ${dev.seller} (${dev.url}).` : ''}${supportEmail ? ` Contact: ${supportEmail}.` : ''}
- Each app has a product page, a privacy page and a support page: ${absolute('/')}APP/, ${absolute('/')}APP/privacy/ and ${absolute('/')}APP/support/ (replace APP with the app id).

${sections}

## Games on runlumi.app

${gameLinks.map((g) => `- [${g.name}](${g.url}): ${g.summary}`).join('\n')}

## More on runlumi.app

${otherSections.map((s) => `- [${s.name}](${s.url}): ${s.summary}`).join('\n')}

## Site

- [All apps](${absolute('/')}): The full directory, grouped by who each app is for.
- [About and press](${absolute('/about/')}): Who makes Tini Apps, how releases are tested, pricing and a press kit.
- [Privacy across Tini Apps](${absolute('/privacy/')}): What every app stores and what it never does.
- [Terms of Use](${absolute('/terms/')}): The licence, subscription and data terms for every app.
- [Support](${absolute('/support/')}): Help pages for each app.
- [Full text for language models](${absolute('/llms-full.txt')}): Every app's summary, facts, fit and FAQ in one file.
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
