/**
 * Stand-ins for the native views, good enough to run every screen once in Node and read what it says. This shows that a
 * screen can be drawn and which words are on it. It does not show what it looks like on a phone.
 */
import { createRequire } from 'node:module';
import * as device from './device.mjs';

const require = createRequire(import.meta.url);
const React = require(require.resolve('react', { paths: [require.resolve('react-dom')] }));
const h = React.createElement;

export const scene = { params: {}, path: '/', dark: false, fontScale: 1, width: 390, went: [] };

const SIDES = { Start: 'InlineStart', End: 'InlineEnd', Horizontal: 'Inline', Vertical: 'Block' };
/** Enough of the style rules of React Native to look at the result in a browser. */
function css(style) {
  const flat = Object.assign({}, ...[style].flat(9).filter(Boolean));
  const out = {};
  // In React Native the more exact rule wins wherever it stands; in CSS the later one does.
  const exact = (key) => Number(/^border(Start|End|Top|Bottom)/.test(key));
  for (const [key, value] of Object.entries(flat).sort(([a], [b]) => exact(a) - exact(b))) {
    const side = key.match(/^(padding|margin)(Start|End|Horizontal|Vertical)$/);
    const edge = key.match(/^border(Start|End)(Width|Color)$/);
    if (side) out[`${side[1]}${SIDES[side[2]]}`] = value;
    else if (edge) out[`borderInline${edge[1]}${edge[2]}`] = value;
    else if (key === 'borderTopEndRadius') out.borderStartEndRadius = value;
    else if (key === 'borderBottomEndRadius') out.borderEndEndRadius = value;
    else if (key === 'start' || key === 'end')
      out[`insetInline${key === 'start' ? 'Start' : 'End'}`] = value;
    else if (key === 'transform')
      out.transform = value
        .map((t) =>
          Object.entries(t).map(([k, v]) => `${k}(${typeof v === 'number' ? `${v}px` : v})`),
        )
        .join(' ');
    else if (key === 'fontSize') out.fontSize = value * scene.fontScale;
    else if (key === 'lineHeight') out.lineHeight = `${value * scene.fontScale}px`;
    else if (
      !['shadowOffset', 'shadowRadius', 'shadowOpacity', 'shadowColor', 'elevation'].includes(key)
    )
      out[key] = value;
  }
  return out;
}
const BOX = {
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  position: 'relative',
  borderStyle: 'solid',
  borderWidth: 0,
  minWidth: 0,
  flexShrink: 0,
};
const box = (tag, extra = {}) =>
  function Box({ style, contentContainerStyle, children, ...p }) {
    const look = typeof style === 'function' ? style({ pressed: false }) : style;
    return h(
      tag,
      {
        role: p.accessibilityRole,
        'aria-label': p.accessibilityLabel,
        'aria-disabled': p.disabled || undefined,
        'aria-hidden': p.accessibilityElementsHidden || undefined,
        style: { ...BOX, ...extra, ...css([look, contentContainerStyle]) },
      },
      children,
    );
  };
export const View = box('div');
export const Pressable = box('div');
export const ScrollView = ({ horizontal, contentContainerStyle, children }) =>
  h(
    View,
    { style: [{ flexDirection: horizontal ? 'row' : 'column' }, contentContainerStyle] },
    children,
  );
export const KeyboardAvoidingView = View;
export const Text = ({ style, children }) => h('span', { style: css(style) }, children);
export const TextInput = ({ value, placeholder, accessibilityLabel, style }) =>
  h('input', {
    readOnly: true,
    value,
    placeholder,
    'aria-label': accessibilityLabel,
    style: { border: 0, background: 'none', ...css(style) },
  });
export const Switch = ({ value }) => h('span', null, value ? '[on]' : '[off]');
export const ActivityIndicator = () => h('span', null, '...');
export const Platform = { OS: 'ios', select: (o) => o.ios ?? o.default };
export const Settings = { get: () => undefined };
export const { Alert, Share } = device;
export const useColorScheme = () => (scene.dark ? 'dark' : 'light');
export const useWindowDimensions = () => ({
  width: scene.width,
  height: scene.height ?? 844,
  fontScale: scene.fontScale,
});
const nothing = { remove() {} };
export const AccessibilityInfo = {
  isReduceMotionEnabled: async () => false,
  addEventListener: () => nothing,
};
export const AppState = { addEventListener: () => nothing, currentState: 'active' };
export const Linking = { openURL: async () => {}, openSettings: async () => {} };

// react, with a store that can be read on a server
export const {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} = React;
export const useSyncExternalStore = (_subscribe, snapshot) => snapshot();

// expo-router
export const router = Object.fromEntries(
  ['push', 'replace', 'navigate', 'back', 'dismissTo'].map((k) => [
    k,
    (to) => scene.went.push([k, to]),
  ]),
);
export const useLocalSearchParams = () => scene.params;
export const usePathname = () => scene.path;
export const usePreventRemove = () => () => {};
export const Stack = () => h('main', null, 'stack');
Stack.Screen = ({ options }) =>
  h(
    'header',
    {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '6px 16px',
        fontWeight: 700,
      },
    },
    options?.title ?? '',
    options?.headerRight?.(),
  );

// everything else that the screens import
export const FlashList = ({ data, renderItem, keyExtractor, ListEmptyComponent }) =>
  h(
    'div',
    null,
    data.length
      ? data.map((item) => h(React.Fragment, { key: keyExtractor(item) }, renderItem({ item })))
      : ListEmptyComponent,
  );
export const Icon = ({ name, size = 22, color }) =>
  h('i', {
    'data-icon': name,
    title: name,
    style: {
      width: size,
      height: size,
      flexShrink: 0,
      borderRadius: 4,
      border: `2px solid ${color}`,
      boxSizing: 'border-box',
    },
  });
export const useTrack = () => () => {};
export const TelemetryProvider = ({ children }) => children;
export const TelemetryConsentToggle = () => h('p', null, 'usage statistics switch');
export const useReviewAtRest = () => {};
export const createReviewRequest = device.createReviewRequest;
export const useSafeAreaInsets = () => ({ top: 47, bottom: 34, left: 0, right: 0 });
export const useCalendars = () => [{ uses24hourClock: false }];
export const useKeepAwake = () => {};
export const StatusBar = () => null;
export const setBackgroundColorAsync = async () => {};
export const GestureHandlerRootView = View;
export const GestureDetector = ({ children }) => children;
export const usePanGesture = (config) => config;
export const useSharedValue = (value) => useState(() => ({ value }))[0];
export const useAnimatedRef = () => useRef(null);
export const useScrollOffset = () => ({ value: 0 });
export const useAnimatedStyle = (work) => work();
export const useAnimatedReaction = () => {};
export const useFrameCallback = () => ({ setActive() {} });
export const withTiming = (v) => v;
export const scrollTo = () => {};
export const scheduleOnRN = (work, ...args) => work(...args);
const Default = ({ children, ...p }) => h(View, p, children);
Default.View = View;
Default.ScrollView = ScrollView;
Default.expoConfig = { version: '1.0.0' };
/** Animated, DateTimePicker and Constants in one: whichever of them a screen takes as its default import. */
export default Default;
