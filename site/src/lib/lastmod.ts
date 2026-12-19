// Last-modified dates for the sitemap, from git history of the files that make up a page. Build-time only.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** The site source root, whether the build runs from the repo root (`--root site`) or from `site/`. */
const siteRoot = existsSync(join(process.cwd(), 'site', 'src'))
  ? join(process.cwd(), 'site')
  : process.cwd();
const today = new Date().toISOString().slice(0, 10);
const cache = new Map<string, string | null>();

const git = (args: string[]): string =>
  execFileSync('git', args, {
    cwd: siteRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();

/**
 * In a shallow clone (as in CI) every file would get the newest commit's date, so clean files get no date there.
 * Without git at all, no file gets a date.
 */
const shallow = (() => {
  try {
    return git(['rev-parse', '--is-shallow-repository']) === 'true';
  } catch {
    return true;
  }
})();

const gitDate = (relative: string): string | null => {
  if (cache.has(relative)) return cache.get(relative) ?? null;
  let date: string | null = null;
  try {
    // A file with uncommitted changes is being changed today.
    if (git(['status', '--porcelain', '--', relative])) date = today;
    else if (!shallow) date = git(['log', '-1', '--format=%cs', '--', relative]) || null;
  } catch {
    date = null;
  }
  cache.set(relative, date);
  return date;
};

/**
 * The newest date among the given site-relative files (such as `src/pages/gridwell/index.astro`) and extra ISO
 * dates, or undefined when none is known, so the sitemap leaves lastmod out rather than guess.
 */
export const lastModified = (
  files: string[],
  extra: (string | null | undefined)[] = [],
): string | undefined => {
  const dates = [...files.map(gitDate), ...extra].filter((d): d is string => Boolean(d)).sort();
  return dates.at(-1);
};
