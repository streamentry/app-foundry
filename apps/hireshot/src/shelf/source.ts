import type { ImageSourcePropType } from 'react-native';
import { demoArt } from '../core/demo.ts';
import { pictureFile } from './pictures.ts';

type Demo = typeof import('./demo-pictures.ts');

/** What an Image shows for a stored path. Null when there is no picture to show. */
export function sourceOf(path: string | null): ImageSourcePropType | null {
  if (path === null) return null;
  // Written out here so that the bundler drops the branch, and the drawings with it, from a normal build.
  if (process.env.EXPO_PUBLIC_DEMO_SEED === '1') {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { DEMO_PICTURES } = require('./demo-pictures.ts') as Demo;
    return DEMO_PICTURES[demoArt.get(path) ?? ''] ?? null;
  }
  return { uri: pictureFile(path).uri };
}
