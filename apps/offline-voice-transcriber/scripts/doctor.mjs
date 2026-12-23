// Check against the pinned Expo SDK's bundledNativeModules.json. The online
// versions endpoint can recommend releases newer than the repository's 7-day
// package-age cutoff; this still runs Expo's full compatibility check locally.
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const expoCli = require.resolve('expo/bin/cli');
const result = spawnSync(process.execPath, [expoCli, 'install', '--check'], {
  env: { ...process.env, EXPO_OFFLINE: '1' },
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
