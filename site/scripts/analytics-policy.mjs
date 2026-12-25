// Checks that the site's Content Security Policy lets Google Analytics count every visit and keeps Google's
// advertising hosts out. Used by check-site.mjs on the built _headers file, and by its test.

/** Google picks one of these hosts for each visitor. A visit sent to a host that is missing is never counted. */
const ANALYTICS_HOSTS = [
  'www.google-analytics.com',
  'region1.google-analytics.com',
  'analytics.google.com',
  'region1.analytics.google.com',
];
/** The site shows no ads and builds no audiences. */
const BLOCKED_HOSTS = [
  'www.google.com',
  'stats.g.doubleclick.net',
  'ad.doubleclick.net',
  'google-analytics.com.example',
];
const KEYWORDS = new Set(["'self'", "'none'", "'unsafe-inline'", 'data:']);
const HOST_SOURCE = /^https:\/\/(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)+$/;

const matches = (source, host) =>
  source.startsWith('https://*.')
    ? host.endsWith(source.slice('https://*'.length))
    : source === `https://${host}`;

/** Returns the problems of the policy in the text of a Cloudflare _headers file; an empty list means it is right. */
export function analyticsPolicyProblems(headers) {
  const policies = [...headers.matchAll(/^\s+Content-Security-Policy: (.+)$/gm)].map((m) => m[1]);
  if (policies.length !== 1)
    return [`expected one Content-Security-Policy, found ${policies.length}`];
  const directives = new Map(
    policies[0].split(';').map((part) => {
      const [name, ...sources] = part.trim().split(/\s+/);
      return [name, sources];
    }),
  );
  const problems = [];
  const sourcesOf = (name) => directives.get(name) ?? [];
  // A source such as "*" or "https:" would let everything through, so only known forms pass.
  for (const [name, sources] of directives)
    for (const source of sources)
      if (!KEYWORDS.has(source) && !HOST_SOURCE.test(source))
        problems.push(`${name} has the unexpected source ${source}`);
  if (!sourcesOf('script-src').some((s) => matches(s, 'www.googletagmanager.com')))
    problems.push('script-src must allow www.googletagmanager.com');
  for (const name of ['connect-src', 'img-src']) {
    for (const host of ANALYTICS_HOSTS)
      if (!sourcesOf(name).some((s) => matches(s, host)))
        problems.push(`${name} must allow ${host}`);
    for (const host of BLOCKED_HOSTS)
      if (sourcesOf(name).some((s) => matches(s, host)))
        problems.push(`${name} must not allow ${host}`);
  }
  return problems;
}
