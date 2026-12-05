import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const apps = new URL('apps/', root);
// Shift Calendar and Idea Lab have their own CI steps. Starter is the design gallery.
const excluded = new Set(['shift-calendar', 'idea-lab', 'starter']);
const names = readdirSync(apps, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !excluded.has(entry.name))
  .map(({ name }) => name)
  .filter((name) => existsSync(new URL(`${name}/package.json`, apps)))
  .sort();

for (const name of names) {
  console.log(`=== Bundling ${name} for iOS and Android ===`);
  const result = spawnSync('npm', ['run', 'bundle', '-w', `./apps/${name}`], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    console.error(`Bundle failed: ${name}`);
    process.exit(result.status ?? 1);
  }
}
console.log(`Exported iOS and Android JS bundles for ${names.length} portfolio apps.`);
