// Pure helpers for site/scripts/indexnow.mjs: read sitemaps, work out which pages a deploy changed, and build the
// IndexNow request body. No network or file access here, so the logic is unit-tested in tests/indexnow-plan.test.mjs.

/** IndexNow accepts at most this many URLs in one request. */
export const MAX_URLS = 10_000;

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };
const unescapeXml = (s) => s.replace(/&(lt|gt|quot|apos|amp);/g, (m) => ENTITIES[m]);

/**
 * The page URLs in a sitemap, each mapped to its lastmod date, or to undefined when the entry has none.
 * Image entries (`<image:loc>`) are not pages and are left out.
 */
export const parseSitemap = (xml) =>
  new Map(
    [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)]
      .map(([, entry]) => [
        entry.match(/<loc>([^<]+)<\/loc>/)?.[1],
        entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1],
      ])
      .filter(([loc]) => loc)
      .map(([loc, lastmod]) => [unescapeXml(loc.trim()), lastmod?.trim()]),
  );

/**
 * The earliest date that can count as today for lastmod: the build dates uncommitted files in UTC, while git dates
 * commits in the committer's time zone. Returned as YYYY-MM-DD.
 */
export const earliestToday = (now = new Date()) => {
  const utc = now.toISOString().slice(0, 10);
  const pad = (n) => String(n).padStart(2, '0');
  const local = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return utc < local ? utc : local;
};

/**
 * The pages to tell IndexNow about when `next` (the built sitemap) replaces `live` (the deployed one):
 * - new pages;
 * - pages whose lastmod changed;
 * - pages dated `since` or later, because lastmod has day precision and a second deploy on the same day would
 *   otherwise look unchanged;
 * - removed pages, so search engines see the 404 and drop them.
 * A page with no lastmod on either side counts as unchanged. The result is sorted and has no duplicates.
 */
export const changedPages = (live, next, since) => {
  const changed = [...next]
    .filter(
      ([url, lastmod]) =>
        !live.has(url) || live.get(url) !== lastmod || (lastmod && lastmod >= since),
    )
    .map(([url]) => url);
  const removed = [...live.keys()].filter((url) => !next.has(url));
  return [...new Set([...changed, ...removed])].sort();
};

/**
 * Whether `url` is an absolute URL below `base/`, already in normalized form, so `..` or `%2e%2e` segments cannot
 * point it outside the folder.
 */
export const isUnder = (url, base) => {
  try {
    return new URL(url).href === url && url.startsWith(`${base}/`);
  } catch {
    return false;
  }
};

/** Turns a site path such as `/gridwell/` into its absolute URL under `base`. */
export const pathUrl = (path, base) => new URL(path.replace(/^\/+/, ''), `${base}/`).href;

/**
 * The JSON body for POST https://api.indexnow.org/indexnow. The key file sits under `base`, and IndexNow accepts
 * only URLs below the key file's folder, so anything else is refused here rather than by the search engines.
 */
export const indexNowBody = ({ base, key, keyFile, urls }) => {
  if (!/^[0-9a-f]{32}$/.test(key))
    throw new Error('The IndexNow key must be 32 lowercase hex characters.');
  if (urls.length === 0) throw new Error('No URLs to send.');
  if (urls.length > MAX_URLS)
    throw new Error(`IndexNow takes at most ${MAX_URLS} URLs; got ${urls.length}.`);
  const outside = urls.filter((url) => !isUnder(url, base));
  if (outside.length) {
    throw new Error(`This key covers only URLs under ${base}/. Refused: ${outside.join(', ')}`);
  }
  return {
    host: new URL(base).host,
    key,
    keyLocation: `${base}/${keyFile}`,
    urlList: [...new Set(urls)],
  };
};

/**
 * The URLs to save before a deploy: the pages it changes plus any still pending from an earlier run, sorted and
 * without duplicates. URLs this key may not send (outside `base/`, or not in normalized form) are returned apart
 * in `dropped`, so a stray sitemap entry is reported instead of blocking every later send.
 */
export const planUrls = ({ live, next, carried, since, base }) => {
  const all = [...new Set([...carried, ...changedPages(live, next, since)])].sort();
  return {
    urls: all.filter((url) => isUnder(url, base)),
    dropped: all.filter((url) => !isUnder(url, base)),
  };
};

/** Whether two parsed sitemaps list the same pages with the same lastmod dates. */
export const sameSitemap = (a, b) =>
  a.size === b.size && [...a].every(([url, lastmod]) => b.has(url) && b.get(url) === lastmod);

/**
 * Whether a failed IndexNow response may succeed if sent again later: rate limiting and server errors. Other
 * statuses (400 bad request, 403 key not valid, 422 URLs or key do not match the host) will not change on a retry.
 */
export const isRetryableStatus = (status) => status === 429 || status >= 500;

/** A parsed sitemap as JSON for the pending file: page URL to lastmod, or null when it has none. */
export const sitemapToJson = (pages) =>
  Object.fromEntries([...pages].map(([url, lastmod]) => [url, lastmod ?? null]));

const malformed = (base) =>
  new Error(
    `The pending IndexNow list is malformed: expected { "urls": [...] } with URLs under ${base}/.`,
  );

/**
 * Validates the pending file's contents, as read from disk. Returns the URLs to send and, when the file records it,
 * the sitemap the planned deploy should make live (a Map like parseSitemap's), or null.
 */
export const readPendingData = (data, base) => {
  const urls = data?.urls;
  if (!Array.isArray(urls) || urls.some((u) => typeof u !== 'string' || !isUnder(u, base))) {
    throw malformed(base);
  }
  const recorded = data.sitemap;
  if (recorded === undefined) return { urls, sitemap: null };
  const valid =
    recorded !== null &&
    typeof recorded === 'object' &&
    !Array.isArray(recorded) &&
    Object.values(recorded).every((lastmod) => lastmod === null || typeof lastmod === 'string');
  if (!valid) throw malformed(base);
  const sitemap = new Map(
    Object.entries(recorded).map(([url, lastmod]) => [url, lastmod ?? undefined]),
  );
  return { urls, sitemap };
};
