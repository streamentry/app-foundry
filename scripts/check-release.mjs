import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manifestFailures } from './check-discovery.mjs';
import { qaChecklistFailures } from './check-qa-checklist.mjs';

const root = new URL('../', import.meta.url);
const requiredChecks = [
  'automation',
  'designAndUsability',
  'privacyAndSecurity',
  'storeAndRecovery',
  'defectReview',
];
const metrics = [
  'coldStartP90Ms',
  'feedbackP95Ms',
  'slowFramesPercent',
  'peakMemoryMiB',
  'downloadMiB',
];

const present = (value) => typeof value === 'string' && value.trim().length > 0;
const passed = (record) => record?.passed === true && present(record.evidence);
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

function readBudgets(design) {
  if (!present(design)) return undefined;
  const section = design.split(/^## Performance budgets[ \t]*\r?$/m)[1]?.split(/^## /m)[0];
  const json = section?.match(/^```json[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/m)?.[1];
  if (!json) return undefined;
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

export function releaseFailures({ app, expo, design, commit, clean, evidence, qa }) {
  const failures = [];
  const require = (condition, message) => {
    if (!condition) failures.push(message);
  };

  const hasDesign = present(design);
  const budgets = readBudgets(design);
  require(hasDesign, `${app}/DESIGN.md is missing or empty.`);
  require(!hasDesign ||
    budgets, `${app}/DESIGN.md needs a Performance budgets section with valid JSON.`);
  require(clean, 'Run preflight in a clean source checkout. Keep the evidence file outside it.');
  require(evidence?.app === app, 'Evidence app must match the requested app path.');
  require(evidence?.commit === commit, `Evidence commit must match HEAD (${commit}).`);
  const versionMatches = present(expo?.version) && evidence?.version === expo.version;
  require(versionMatches, 'Evidence version must match the app version.');
  const defectList = evidence?.openDefects;
  require(Array.isArray(defectList) &&
    defectList.length === 0, 'Evidence must record zero open defects.');
  require(present(evidence?.approval), 'Record the human publication approval reference.');

  for (const key of requiredChecks) {
    const check = evidence?.checks?.[key];
    require(passed(check), `${key} needs a passing result and evidence reference.`);
  }

  const targets = [
    { platform: 'ios', id: expo?.ios?.bundleIdentifier, build: expo?.ios?.buildNumber },
    { platform: 'android', id: expo?.android?.package, build: expo?.android?.versionCode },
  ].filter(
    ({ platform }) =>
      expo?.platforms === undefined ||
      (Array.isArray(expo.platforms) && expo.platforms.includes(platform)),
  );
  require(targets.length > 0, 'The app must declare a supported mobile platform.');

  const artifacts = Object.fromEntries(
    targets.map(({ platform }) => [platform, evidence?.platforms?.[platform]?.artifact]),
  );
  failures.push(...qaChecklistFailures({ ...qa, app, commit, artifacts }));

  for (const { platform, id, build } of targets) {
    const record = evidence?.platforms?.[platform];
    const idMatches = present(id) && record?.appId === id;
    const buildMatches =
      present(record?.build) && (build === undefined || record.build === String(build));
    require(idMatches, `${platform}: evidence must match the app identifier.`);
    require(buildMatches, `${platform}: record the build number matching app config when specified.`);
    require(present(record?.artifact), `${platform}: record the signed artifact reference.`);
    const deviceQaPasses = passed(record?.deviceQa);
    const performance = record?.performance;
    require(deviceQaPasses, `${platform}: physical device QA needs a passing result and evidence reference.`);
    require(present(
      performance?.evidence,
    ), `${platform}: record the performance measurements reference.`);

    if (!budgets) continue;
    for (const name of metrics) {
      const limit = budgets?.[platform]?.[name];
      const validLimit =
        Number.isFinite(limit) &&
        (name === 'slowFramesPercent' ? limit >= 0 && limit <= 100 : limit > 0);
      require(validLimit, `${platform}: set a valid ${name} limit in DESIGN.md.`);
      if (!validLimit) continue;
      const observed = performance?.metrics?.[name];
      const withinBudget = Number.isFinite(observed) && observed >= 0 && observed <= limit;
      require(withinBudget, `${platform}: ${name} must have a numeric measurement within its budget of ${limit}.`);
    }
  }

  return failures;
}

function main([app, evidencePath, ...extra]) {
  if (!/^apps\/(?:ideas\/)?[a-z0-9][a-z0-9-]*$/.test(app) || !evidencePath || extra.length) {
    throw new Error('Usage: npm run release:check -- <app-path> <evidence.json>');
  }
  if (app === 'apps/starter' || app === 'apps/idea-lab') {
    throw new Error(`${app} is an internal gallery and cannot be submitted.`);
  }
  const git = (...args) =>
    execFileSync('git', ['--no-optional-locks', ...args], { cwd: root, encoding: 'utf8' }).trim();
  const commit = git('rev-parse', 'HEAD');
  const committedFile = (path) => git('show', `${commit}:${path}`);
  const committedMarkdown = (path) => {
    const entry = git('ls-tree', commit, '--', path);
    return /^100\d{3} blob /.test(entry) ? committedFile(path) : '';
  };
  const { expo } = JSON.parse(committedFile(`${app}/app.json`));
  const evidenceFile = resolve(evidencePath);
  const evidence = readJson(evidenceFile);
  const completed = present(evidence?.qaChecklist)
    ? readFileSync(resolve(dirname(evidenceFile), evidence.qaChecklist), 'utf8')
    : '';
  const failures = releaseFailures({
    app,
    expo,
    design: committedMarkdown(`${app}/DESIGN.md`),
    commit,
    clean: git('status', '--porcelain=v1', '--untracked-files=normal') === '',
    evidence,
    qa: {
      master: committedMarkdown('QA-checklist-master.md'),
      planned: committedMarkdown(`${app}/QA-checklist.md`),
      completed,
    },
  });
  let discovery;
  try {
    discovery = JSON.parse(committedFile(app + '/discovery.json'));
  } catch {
    discovery = null;
  }
  failures.push(...manifestFailures(discovery, app, true, expo?.platforms ?? ['ios', 'android']));
  if (failures.length) throw new Error(failures.map((failure) => `- ${failure}`).join('\n'));
  console.log(
    `Release evidence passes preflight for ${app}. Review the linked results before submitting.`,
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`Release blocked\n${error.message}`);
    process.exitCode = 1;
  }
}
