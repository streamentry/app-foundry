// Tells IndexNow search engines (Bing, Yandex, Seznam, Naver and others; not Google) which pages changed, so they
// recrawl them soon instead of whenever they next visit. `npm run site:deploy` does this on its own:
//
//   --plan          before the deploy: compares the built sitemap with the live one and saves the new, re-dated and
//                   removed pages, with the sitemap the deploy should make live, to site/.indexnow-pending.json
//   --after-deploy  after the deploy: waits until the live sitemap matches that plan, sends the list and deletes it.
//                   A failure here prints a warning but does not fail the deploy, which is already live.
//
// By hand, from the repo root: `npm run site:indexnow` sends a list a failed send left behind (add `-- --force` to
// skip the live-sitemap check); `-- --all` sends every page in the live sitemap; `-- /gridwell/ /about/` sends just
// those pages; `--dry-run` prints the request and sends nothing to IndexNow.
//
// The key is public by design: search engines fetch the key file to confirm the site owns the submission. The file
// lives under /apps/, so IndexNow accepts URLs under /apps/ only.
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  earliestToday,
  indexNowBody,
  isRetryableStatus,
  parseSitemap,
  pathUrl,
  planUrls,
  readPendingData,
  sameSitemap,
  sitemapToJson,
} from './indexnow-plan.mjs';

const BASE = 'https://runlumi.app/apps';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const site = new URL('../', import.meta.url);
const PENDING = new URL('.indexnow-pending.json', site);
const BUILT_SITEMAP = new URL('dist/client/apps/sitemap.xml', site);
const PENDING_NAME = 'site/.indexnow-pending.json';
const FLAGS = new Set(['--plan', '--after-deploy', '--all', '--force', '--dry-run']);
const LIVE_CHECKS = 12;
const LIVE_CHECK_GAP_MS = 5_000;

const args = process.argv.slice(2);
const has = (flag) => args.includes(flag);
const paths = args.filter((a) => !a.startsWith('-'));

const fetchText = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
};
const liveSitemap = async () => parseSitemap(await fetchText(`${BASE}/sitemap.xml`));

/** A failure that a later run can retry: the network, IndexNow rate limits or server errors, a key not yet live. */
const retryable = (error) => Object.assign(error, { retryable: true });

const readPending = () => {
  if (!existsSync(PENDING)) return null;
  let data;
  try {
    data = JSON.parse(readFileSync(PENDING, 'utf8'));
  } catch {
    throw new Error(
      `${PENDING_NAME} is not valid JSON. Delete it, then run --all to resend every page.`,
    );
  }
  return readPendingData(data, BASE);
};

/** A pending list carried into a new plan. An unreadable one is reported and dropped so it cannot block deploys. */
const carriedUrls = () => {
  try {
    return readPending()?.urls ?? [];
  } catch (error) {
    console.warn(`IndexNow plan: ignoring the earlier pending list. ${error.message}`);
    return [];
  }
};

/** Writes the pending file through a temporary file, so an interrupted write never leaves half a list. */
const writePending = (data) => {
  const temp = new URL('.indexnow-pending.json.tmp', site);
  writeFileSync(temp, `${JSON.stringify(data, null, 2)}\n`);
  renameSync(temp, PENDING);
};

/** Before a deploy: save the pages it changes and the sitemap it should make live. */
const plan = async () => {
  if (!existsSync(BUILT_SITEMAP)) {
    throw new Error(`No built sitemap at ${fileURLToPath(BUILT_SITEMAP)}. Build first.`);
  }
  const next = parseSitemap(readFileSync(BUILT_SITEMAP, 'utf8'));
  let live = new Map();
  try {
    live = await liveSitemap();
  } catch (error) {
    console.warn(
      `IndexNow plan: could not read the live sitemap (${error.message}), so every page will be sent.`,
    );
  }
  const carried = carriedUrls();
  const { urls, dropped } = planUrls({ live, next, carried, since: earliestToday(), base: BASE });
  if (dropped.length) console.warn(`IndexNow plan: this key cannot send ${dropped.join(', ')}`);
  if (has('--dry-run')) {
    console.log(urls.join('\n'));
    console.log(`IndexNow plan (dry run): ${urls.length} page(s) would be sent after the deploy.`);
    return;
  }
  writePending({ planned: new Date().toISOString(), urls, sitemap: sitemapToJson(next) });
  const note = carried.length
    ? `, including ${carried.length} still pending from an earlier run`
    : '';
  console.log(`IndexNow plan: ${urls.length} page(s) to send after the deploy${note}.`);
};

/**
 * Waits until the live sitemap is the one the plan recorded, so engines are only told about pages that are live.
 * A mismatch means the deploy failed, has not reached the edge yet, or another deploy replaced it.
 */
const waitForPlannedDeploy = async (expected) => {
  for (let check = 1; check <= LIVE_CHECKS; check += 1) {
    const live = await liveSitemap().catch(() => null);
    if (live && sameSitemap(live, expected)) return;
    if (check < LIVE_CHECKS) await new Promise((resolve) => setTimeout(resolve, LIVE_CHECK_GAP_MS));
  }
  throw new Error(
    'The live sitemap does not match the deploy this list was planned for, so the deploy failed or is not live ' +
      `yet. The list is kept in ${PENDING_NAME}: the next npm run site:deploy sends it, or send it now with ` +
      'npm run site:indexnow -- --force.',
  );
};

/** The URLs to send, whether they came from the pending file, and the sitemap the plan expects live. */
const chooseUrls = async () => {
  if (paths.length) return { urls: paths.map((p) => pathUrl(p, BASE)), fromPending: false };
  if (has('--all')) return { urls: [...(await liveSitemap()).keys()], fromPending: false };
  const pending = readPending();
  return { urls: pending?.urls ?? null, fromPending: true, expected: pending?.sitemap };
};

const readKey = () => {
  const dir = new URL('public/', site);
  const files = readdirSync(dir).filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
  if (files.length !== 1) {
    throw new Error(`Expected one IndexNow key file in site/public/, found ${files.length}.`);
  }
  return { keyFile: files[0], key: readFileSync(new URL(files[0], dir), 'utf8').trim() };
};

const post = async (body) => {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  }).catch((error) => {
    throw retryable(error);
  });
  // 200: accepted. 202: accepted while IndexNow is still validating the key.
  if (res.status === 200 || res.status === 202) return res.status;
  const error = new Error(
    `IndexNow answered HTTP ${res.status} ${(await res.text()).slice(0, 300)}`,
  );
  if (isRetryableStatus(res.status)) throw retryable(error);
  throw Object.assign(error, { final: true });
};

/** After a deploy, or by hand: send the chosen URLs. */
const send = async () => {
  const { urls, fromPending, expected } = await chooseUrls();
  if (urls === null) {
    console.log(
      'IndexNow: nothing pending. Pass --all for every page in the live sitemap, or paths such as /gridwell/.',
    );
    return;
  }
  if (urls.length === 0) {
    console.log('IndexNow: no changed pages to send.');
    if (fromPending && !has('--dry-run')) rmSync(PENDING);
    return;
  }
  const { key, keyFile } = readKey();
  const body = indexNowBody({ base: BASE, key, keyFile, urls });
  if (has('--dry-run')) return console.log(JSON.stringify(body, null, 2));
  if (fromPending && expected && !has('--force')) await waitForPlannedDeploy(expected);
  const liveKey = await fetchText(body.keyLocation).catch(() => '');
  if (liveKey.trim() !== key) {
    throw retryable(new Error(`The key file is not live at ${body.keyLocation}.`));
  }
  try {
    const status = await post(body);
    console.log(`IndexNow: sent ${body.urlList.length} page(s) (HTTP ${status}).`);
  } catch (error) {
    // A final rejection will not pass on a retry either, so do not let the list pile up across deploys.
    if (error.final && fromPending) {
      rmSync(PENDING);
      error.message += `. The list was discarded; fix the cause, then run npm run site:indexnow -- --all.`;
    }
    throw error;
  }
  if (fromPending) rmSync(PENDING);
};

const report = (error) => {
  const cause = error.cause ? ` (${error.cause.message ?? error.cause})` : '';
  const retry =
    error.retryable && existsSync(PENDING)
      ? ` The list is kept in ${PENDING_NAME}; retry with npm run site:indexnow.`
      : '';
  return `${error.message}${cause}${retry}`;
};

const unknown = args.filter((a) => a.startsWith('-') && !FLAGS.has(a));
if (unknown.length) {
  console.error(
    `IndexNow: unknown option ${unknown.join(', ')}. Options: ${[...FLAGS].join(', ')}.`,
  );
  process.exit(2);
}
try {
  await (has('--plan') ? plan() : send());
} catch (error) {
  if (has('--after-deploy')) {
    console.warn(`WARNING: the deploy is live, but IndexNow was not told. ${report(error)}`);
  } else {
    console.error(`IndexNow: ${report(error)}`);
    process.exitCode = 1;
  }
}
