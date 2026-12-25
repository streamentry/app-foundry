/**
 * Runs the real pages in Node: React's own renderer over a tiny stand-in for a document, and stand-ins for the native
 * components that remember their props. It shows that pages render, react and can be operated by their labels. It shows
 * nothing about how they look.
 */
import { createRequire, register } from 'node:module';
import * as shopfloor from './shopfloor.mjs';

/** The React that react-dom itself uses. */
const require = createRequire(createRequire(import.meta.url).resolve('react-dom/client'));

class Node {
  constructor(tag, text = null) {
    Object.assign(this, {
      tagName: tag,
      nodeName: tag,
      text,
      childNodes: [],
      parentNode: null,
      attributes: {},
    });
    this.nodeType = tag === '#text' ? 3 : tag === '#document' ? 9 : 1;
    this.namespaceURI = 'http://www.w3.org/1999/xhtml';
    this.style = { setProperty() {} };
  }
  get ownerDocument() {
    return globalThis.document;
  }
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get lastChild() {
    return this.childNodes.at(-1) ?? null;
  }
  get nextSibling() {
    const all = this.parentNode?.childNodes ?? [];
    return all[all.indexOf(this) + 1] ?? null;
  }
  get nodeValue() {
    return this.text;
  }
  set nodeValue(v) {
    this.text = v;
  }
  get textContent() {
    return this.text ?? this.childNodes.map((c) => c.textContent).join('');
  }
  set textContent(v) {
    this.childNodes = v === '' ? [] : [new Node('#text', v)];
  }
  appendChild(c) {
    return this.insertBefore(c, null);
  }
  insertBefore(c, before) {
    c.parentNode?.removeChild(c);
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length;
    this.childNodes.splice(at, 0, c);
    c.parentNode = this;
    return c;
  }
  removeChild(c) {
    this.childNodes = this.childNodes.filter((x) => x !== c);
    c.parentNode = null;
    return c;
  }
  setAttribute(k, v) {
    this.attributes[k] = String(v);
  }
  removeAttribute(k) {
    delete this.attributes[k];
  }
  addEventListener() {}
  removeEventListener() {}
}
const doc = new Node('#document');
doc.createElement = (t) => new Node(t);
doc.createElementNS = (_, t) => new Node(t);
doc.createTextNode = (t) => new Node('#text', t);
doc.documentElement = new Node('html');
doc.defaultView = globalThis;
globalThis.document = doc;
globalThis.window = globalThis;
globalThis.HTMLIFrameElement = class {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
globalThis.addEventListener ??= () => undefined;
globalThis.removeEventListener ??= () => undefined;

const React = require('react');
const { createRoot } = require('react-dom/client');
const { act, createElement: h, useEffect, useLayoutEffect } = React;

export const scene = {
  route: { pathname: '/', params: {} },
  back: [],
  dark: false,
  fontScale: 1,
  guard: null,
  tracked: [],
};

/** One stand-in for everything that is a box, a text or a control. Its props can be found again on the node. */
const box = (kind) =>
  function Box({ children, onLayout, ...props }) {
    useLayoutEffect(() => {
      onLayout?.({ nativeEvent: { layout: { width: 390, height: 640 } } });
    }, []);
    const style = [props.style]
      .map((s) => (typeof s === 'function' ? s({ pressed: false }) : s))
      .flat(9);
    const id =
      (records.push({ kind, props, style: Object.assign({}, ...style.filter(Boolean)) }),
      records.length - 1);
    return h(kind, { 'data-record': String(id) }, children);
  };
let records = [];

export const View = box('view');
export const Text = box('text');
export const ScrollView = box('scroll');
export const KeyboardAvoidingView = box('avoid');
export const Pressable = box('press');
export const TextInput = box('input');
export const Switch = box('switch');
export const GestureHandlerRootView = box('gesture-root');
export const GestureDetector = ({ children }) => children;
export const usePanGesture = (c) => c;
export const usePinchGesture = (c) => c;
export const useSimultaneousGestures = (...g) => g;
export const cancelAnimation = () => undefined;
export const withDecay = () => 0;
export const useSharedValue = (v) => React.useRef({ value: v }).current;
export const useAnimatedStyle = (f) => f();
export const scheduleOnRN = (f, ...a) => f(...a);
export const Icon = ({ name }) => h('icon', { 'data-name': name });
export const FlashList = ({ data, renderItem, ListHeaderComponent, ListEmptyComponent }) =>
  h(
    'list',
    null,
    ListHeaderComponent,
    data.length
      ? data.map((item, index) => h(React.Fragment, { key: index }, renderItem({ item, index })))
      : ListEmptyComponent,
  );
export const TelemetryProvider = ({ children }) => children;
export const TelemetryConsentToggle = () => null;
export const useTrack = () => (name, props) => scene.tracked.push([name, props]);
export const useReviewAtRest = () => undefined;
export const StatusBar = () => null;
export const setBackgroundColorAsync = async () => undefined;
export const useColorScheme = () => (scene.dark ? 'dark' : 'light');
export const useWindowDimensions = () => ({ width: 390, height: 844, fontScale: scene.fontScale });
export const useSafeAreaInsets = () => ({ top: 47, bottom: 34, left: 0, right: 0 });
export const useHeaderHeight = () => 91;
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => false,
  addEventListener: () => ({ remove() {} }),
};
export const AppState = { addEventListener: () => ({ remove() {} }) };
export const Linking = { openURL: async () => true, openSettings: async () => undefined };
export const Platform = Object.assign(shopfloor.Platform, {
  select: (o) => o[shopfloor.Platform.OS] ?? o.default,
});
export const useLocalSearchParams = () => scene.route.params;
export const usePathname = () => scene.route.pathname;
export const usePreventRemove = (on, callback) => {
  useEffect(() => {
    scene.guard = on ? callback : null;
  });
  return () => (scene.guard = null);
};
const visit = (to) =>
  (scene.route = typeof to === 'string' ? { pathname: to, params: {} } : { params: {}, ...to });
export const router = {
  push: (to) => (scene.back.push(scene.route), visit(to)),
  navigate: (to) => (scene.back.push(scene.route), visit(to)),
  replace: visit,
  dismissTo: (to) => ((scene.back = []), visit(to)),
  back: () => {
    if (scene.guard) throw new Error('left with unsaved changes');
    scene.route = scene.back.pop() ?? { pathname: '/', params: {} };
  },
};
export const Stack = ({ children }) => h('stack', null, children);
Stack.Screen = ({ options = {} }) =>
  h('header', { 'data-title': options.title }, options.headerRight?.());
export const addNotificationResponseReceivedListener = () => ({ remove() {} });
export const getLastNotificationResponse = () => null;
export const clearLastNotificationResponse = () => undefined;
export { View as AnimatedView };
export default { View, expoConfig: { version: '1.0.0' } };
export * from './shopfloor.mjs';
// The real one, not the shortcut that the storage tests use.
export const useSyncExternalStore = React.useSyncExternalStore;

const STAND_INS = [
  'react-native',
  'react-native-gesture-handler',
  'react-native-reanimated',
  'react-native-worklets',
  'react-native-safe-area-context',
  '@shopify/flash-list',
  '@foundry/icons',
  '@foundry/telemetry',
  '@foundry/review-request',
  'expo-router',
  'expo-router/react-navigation',
  'expo-constants',
  'expo-status-bar',
  'expo-system-ui',
  'expo-sqlite',
  'expo-notifications',
  'expo-file-system',
  'expo-sharing',
  'expo-print',
  'expo-haptics',
  'expo-crypto',
];
/** Page files are TypeScript with JSX, which Node does not read by itself. */
const hooks = `
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const ts = createRequire(${JSON.stringify(import.meta.url)})('typescript');
const names = ${JSON.stringify(STAND_INS)};
const reactAt = (s) => ({ url: 'file://' + createRequire(${JSON.stringify(require.resolve('react-dom/client'))}).resolve(s), shortCircuit: true });
export const resolve = (s, c, n) => names.includes(s) ? { url: ${JSON.stringify(import.meta.url)}, shortCircuit: true }
  : s === 'react' || s === 'react/jsx-runtime' ? reactAt(s) : n(s, c);
export const load = (url, c, n) => url.endsWith('.tsx') ? { format: 'module', shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), 'utf8'), {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, verbatimModuleSyntax: false, allowImportingTsExtensions: true, noEmit: false } }).outputText } : n(url, c);
`;
export const raise = () => register(`data:text/javascript,${encodeURIComponent(hooks)}`);

let root = null;
let page = null;
// Every page is another moment, so that a tap on the next one is not taken for the second half of a double tap.
const clock = Date.now;
let ahead = 0;
Date.now = () => clock() + ahead;
export async function curtain() {
  ahead += 1000;
  if (root) await act(async () => root.unmount());
  root = null;
}
export async function show() {
  const name = scene.route.pathname === '/' ? 'index' : scene.route.pathname.slice(1);
  const { default: Page } = await import(`../app/${name}.tsx`);
  await curtain();
  records = [];
  scene.guard = null;
  page = new Node('main');
  root = createRoot(page, { onUncaughtError: (e) => (scene.crash = e) });
  scene.crash = null;
  await act(async () => root.render(h(Page)));
  await act(async () => shopfloor.breathe());
  if (scene.crash) throw scene.crash;
}

export const stage = () => page;
const all = (node = page) => [node, ...node.childNodes.flatMap((c) => all(c))];
export const recordOf = (node) => records[Number(node.attributes?.['data-record'] ?? -1)];
export const things = (kind) =>
  all()
    .filter((n) => n.tagName === kind)
    .map((node) => ({ node, words: node.textContent, ...recordOf(node) }));
export const words = () => page.textContent;
export const icons = () =>
  all()
    .filter((n) => n.tagName === 'icon')
    .map((n) => n.attributes['data-name']);

/** Touches the control with this name, as a screen reader would find it, and follows where it leads. */
export async function touch(label) {
  const found = things('press').filter(({ props }) =>
    label instanceof RegExp
      ? label.test(props.accessibilityLabel)
      : props.accessibilityLabel === label,
  );
  if (found.length === 0)
    throw new Error(
      `nothing is called ${label}; there is: ${things('press')
        .map((p) => p.props.accessibilityLabel)
        .join(' | ')}`,
    );
  if (found[0].props.disabled) throw new Error(`${label} is off`);
  const from = scene.route;
  await act(async () => {
    found[0].props.onPress();
    await shopfloor.breathe();
  });
  if (scene.crash) throw scene.crash;
  if (scene.route !== from) await show();
}
export async function type(label, text) {
  const field = things('input').find(({ props }) => props.accessibilityLabel.startsWith(label));
  await act(async () => field.props.onChangeText(text));
}
/** For changes from outside the page. */
export const meanwhile = (work) =>
  act(async () => {
    work();
    await shopfloor.breathe();
  });
/** Answers the last question the system asked. */
export async function reply(button) {
  const asked = shopfloor.floor.said.pop();
  const from = scene.route;
  await act(async () => {
    asked.buttons.find((b) => b.text === button).onPress?.();
    await shopfloor.breathe();
  });
  if (scene.route !== from) await show();
  return asked;
}
