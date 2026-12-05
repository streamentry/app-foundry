// Guardrail from docs/design/ICONS-AND-CONTROLS.md: visible button labels stay short
// and never use text glyphs as icons. IconButton labels are spoken names and are exempt.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const MAX_LABEL_WORDS = 3;
const SKIP_DIRS = new Set(['node_modules', 'dist', 'dist-ios', 'dist-android', 'ios', 'android', '.expo']);
// A JSX button-like element (name ends in Button, Tap, Action or Chip) with a literal label.
// Attribute text may hold {…} expressions (three levels deep) such as onPress={() => { save({ id }); }}.
const ELEMENT = /<((?:[A-Z][A-Za-z]*)?(?:Button|Tap|Action|Chip))\b((?:[^<>{}]|\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})*?)\/?>/gs;
const LABEL = /\slabel=(?:"([^"]*)"|\{\s*'([^']*)'\s*\}|\{\s*"([^"]*)"\s*\}|\{\s*`([^`$]*)`\s*\})/;
const GLYPH = /^\s*(?:[+←→✓✔×]|->|<-)\s*/u;

/** Returns the label problems in one source file. */
export function labelProblems(source, file = 'source.tsx') {
  const problems = [];
  for (const match of source.matchAll(ELEMENT)) {
    const [, tag, attributes] = match;
    if (tag === 'IconButton') continue;
    const found = attributes.match(LABEL);
    if (!found) continue;
    const label = (found[1] ?? found[2] ?? found[3] ?? found[4] ?? '').trim();
    if (!label) continue;
    const line = source.slice(0, match.index).split('\n').length;
    if (GLYPH.test(label)) {
      problems.push(`${file}:${line} <${tag}> label "${label}" starts with a text glyph; use the icon prop instead`);
      continue;
    }
    const words = label.split(/\s+/).filter(Boolean).length;
    if (words > MAX_LABEL_WORDS) {
      problems.push(`${file}:${line} <${tag}> label "${label}" has ${words} words (max ${MAX_LABEL_WORDS}); move detail to accessibilityLabel`);
    }
  }
  return problems;
}

function* sourceFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name) && !entry.name.startsWith('.')) yield* sourceFiles(join(dir, entry.name));
    } else if (entry.name.endsWith('.tsx')) {
      yield join(dir, entry.name);
    }
  }
}

export function repositoryProblems(root) {
  const problems = [];
  for (const top of ['apps', 'packages']) {
    for (const file of sourceFiles(join(root, top))) {
      problems.push(...labelProblems(readFileSync(file, 'utf8'), relative(root, file)));
    }
  }
  return problems;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const problems = repositoryProblems(root);
  if (problems.length > 0) {
    console.error(`UI copy check failed (${problems.length}). See docs/design/ICONS-AND-CONTROLS.md.\n` + problems.join('\n'));
    process.exit(1);
  }
  console.log('UI copy check passed: button labels are short and use icons, not text glyphs.');
}
