import { appById, availability } from './catalog';

/** Per-app decision content (src/content/apps/<id>.json). Rules: site/scripts/check-content.mjs. */
export interface FaqItem {
  q: string;
  a: string;
}

export interface AppContent {
  id: string;
  primaryQuery: string;
  h1: string;
  answer: string;
  facts: { price: string; highlight?: string; export?: string; reminders?: string };
  bestFor: string[];
  notFor: string[];
  steps: { title: string; text: string }[];
  faq: FaqItem[];
  related: string[];
}

const files = import.meta.glob<AppContent>('../content/apps/*.json', {
  eager: true,
  import: 'default',
});

const byId = new Map<string, AppContent>(
  Object.entries(files).map(([path, content]) => {
    const id = path
      .split('/')
      .pop()!
      .replace(/\.json$/, '');
    if (content.id !== id)
      throw new Error(`content/apps/${id}.json: id "${content.id}" does not match the file name`);
    return [id, content];
  }),
);

/** Where the app can be downloaded, built from store data so it cannot go stale in the content files. */
const availabilityFaq = (id: string): FaqItem[] => {
  const app = appById(id);
  return app ? [{ q: `Is ${app.name} on iPhone and Android?`, a: availability(app) }] : [];
};

/** The decision content for an app. Every catalog app must have one, so a missing file fails the build. */
export const contentFor = (id: string): AppContent => {
  const content = byId.get(id);
  if (!content)
    throw new Error(
      `Missing site/src/content/apps/${id}.json (run node site/scripts/check-content.mjs)`,
    );
  return { ...content, faq: [...content.faq, ...availabilityFaq(id)] };
};
