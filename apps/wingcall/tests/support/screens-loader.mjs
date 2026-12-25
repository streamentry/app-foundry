/** Sends native modules to the stand-ins and turns .tsx into something Node can run. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require('typescript');
const reactDom = require.resolve('react-dom');
const DEVICE = new Set([
  'expo-sqlite',
  'expo-notifications',
  'expo-file-system',
  'expo-sharing',
  'expo-print',
  'expo-haptics',
  'expo-crypto',
]);
const SCREEN = new Set([
  'react',
  'react-native',
  'expo-router',
  'expo-constants',
  'expo-keep-awake',
  'expo-localization',
  'expo-status-bar',
  'expo-system-ui',
  'react-native-reanimated',
  'react-native-gesture-handler',
  'react-native-worklets',
  'react-native-safe-area-context',
  '@react-native-community/datetimepicker',
  '@shopify/flash-list',
  '@foundry/icons',
  '@foundry/telemetry',
  '@foundry/review-request',
]);
const here = (name) => ({ url: new URL(name, import.meta.url).href, shortCircuit: true });

export async function resolve(name, context, next) {
  const fromApp = !context.parentURL?.includes('/node_modules/');
  if (fromApp && DEVICE.has(name)) return here('./device.mjs');
  if (fromApp && SCREEN.has(name)) return here('./screen.mjs');
  if (name === 'react/jsx-runtime')
    return {
      url: pathToFileURL(require.resolve(name, { paths: [reactDom] })).href,
      shortCircuit: true,
    };
  return next(name, context);
}
export async function load(url, context, next) {
  if (!url.endsWith('.tsx')) return next(url, context);
  const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2023,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  return { format: 'module', source: outputText, shortCircuit: true };
}
