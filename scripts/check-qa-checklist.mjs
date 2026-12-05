function parseChecklist(text) {
  const scorecard = text.split(/^## Scorecard[ \t]*\r?$/m)[1]?.split(/^## /m)[0] ?? '';
  const rubrics = Array.from(
    scorecard.matchAll(
      /^\|[ \t]*([A-Z][A-Z0-9]*)[ \t]*\|([^|\r\n]*)\|([^|\r\n]*)\|([^|\r\n]*)\|[ \t]*\r?$/gm,
    ),
    ([, id, title, score, evidence]) => ({
      id,
      title: title.trim(),
      score: score.trim(),
      evidence: evidence.trim(),
    }),
  );
  const cases = Array.from(
    text.matchAll(/^- \[([ xX])\] ([A-Z][A-Z0-9]*-\d{2,}) ([^\r\n]+)$/gm),
    ([, mark, id, result]) => {
      const exclusion = result.trimEnd().match(/^(.*?) \[N\/A:([^\]]*)\]$/);
      return {
        id,
        text: exclusion ? exclusion[1] : result.trimEnd(),
        checked: mark.toLowerCase() === 'x',
        exclusion: exclusion?.[2].trim(),
      };
    },
  );
  return { rubrics: rubrics.filter(({ id }) => id !== 'ID'), cases };
}

function entry(rows, id) {
  const matches = rows.filter((row) => row.id === id);
  return matches.length === 1 ? matches[0] : undefined;
}

function field(report, name) {
  const prefix = `- ${name}:`;
  const rows = report.split(/\r?\n/).filter((row) => row.startsWith(prefix));
  return rows.length === 1 ? rows[0].slice(prefix.length).trim() : '';
}

export function qaChecklistFailures({
  app,
  commit,
  artifacts,
  master = '',
  planned = '',
  completed = '',
}) {
  const required = parseChecklist(master);
  if (!required.rubrics.length || !required.cases.length) {
    return ['Use the committed QA-checklist-master.md with its scorecard and numbered cases.'];
  }

  const failures = [];
  const appChecks = parseChecklist(planned);
  if (!planned.trim()) {
    failures.push(`Commit ${app}/QA-checklist.md copied from QA-checklist-master.md.`);
  } else {
    const missing = [
      ...required.rubrics.filter((row) => entry(appChecks.rubrics, row.id)?.title !== row.title),
      ...required.cases.filter((row) => entry(appChecks.cases, row.id)?.text !== row.text),
    ];
    if (missing.length) {
      failures.push(
        `Refresh the app QA checklist from the master. Missing or changed: ${missing.map((row) => row.id).join(', ')}.`,
      );
    }
  }

  if (!completed.trim()) {
    failures.push('Set qaChecklist in the release evidence to the completed QA-checklist.md.');
    return failures;
  }

  if (field(completed, 'App path') !== app || field(completed, 'Candidate commit') !== commit) {
    failures.push('The completed QA checklist must identify the same app and source commit.');
  }
  for (const [platform, artifact] of Object.entries(artifacts)) {
    const label = platform === 'ios' ? 'iOS artifact' : 'Android artifact';
    if (!artifact || field(completed, label) !== artifact) {
      failures.push(`The completed QA checklist must identify the same ${label}.`);
    }
  }
  for (const name of [
    'Review date',
    'QA reviewer',
    'Device matrix and test datasets',
    'Defect log and retest evidence',
  ]) {
    if (!field(completed, name)) failures.push(`Fill ${name} in the completed QA checklist.`);
  }

  const reported = parseChecklist(completed);
  for (const { id, title } of required.rubrics) {
    const result = entry(reported.rubrics, id);
    const score = Number(result?.score);
    if (
      result?.title !== title ||
      !/^\d+(?:\.\d+)?$/.test(result.score) ||
      !(score > 9 && score <= 10)
    ) {
      failures.push(`${id} needs one score strictly above 9/10 and at most 10/10.`);
    }
    if (!result?.evidence) failures.push(`${id} needs an evidence reference.`);
  }

  const masterIds = new Set(required.cases.map((row) => row.id));
  const expected = [...required.cases, ...appChecks.cases.filter((row) => !masterIds.has(row.id))];
  const unfinished = [];
  for (const { id, text } of expected) {
    const result = entry(reported.cases, id);
    const excludedWithReason = text.startsWith('(If ') && !!result?.exclusion;
    if (
      !result?.checked ||
      result.text !== text ||
      (result.exclusion !== undefined && !excludedWithReason)
    ) {
      unfinished.push(id);
    }
  }
  if (unfinished.length) {
    failures.push(
      `Complete every numbered QA case. Unfinished or invalid: ${unfinished.join(', ')}.`,
    );
  }

  return failures;
}
