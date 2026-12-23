import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import {
  Dimensions,
  Keyboard,
  LayoutAnimation,
  Platform,
  StyleSheet,
  View,
  type KeyboardEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

/**
 * Pads the bottom of the screen by the part the keyboard covers, so an in-flow footer stays visible
 * above it.
 *
 * iOS: stack screens and iPhone page sheets both reach the bottom of the screen, so the overlap is
 * screen height minus the keyboard's top. It is not measured, because measureInWindow inside a native
 * modal sheet reports sheet-relative coordinates under the new architecture. (That is also why
 * KeyboardAvoidingView under-pads there, and in a sheet whose field autofocuses before layout settles.)
 * Android: modals are full screen and the window may already be resized for the keyboard, so the
 * overlap is measured from the view's on-screen bottom. A resized window gives 0.
 *
 * The empty first child matters. In an iOS form sheet, react-native-screens follows first children down to
 * a scroll view and forces it to the height of the whole sheet, so its end stays behind the footer and the
 * keyboard and cannot be scrolled into view.
 */
export function KeyboardFill({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const apply = (next: number, duration: number) => {
      setInset((prev) => {
        if (Math.abs(prev - next) < 1) return prev;
        if (ios && duration > 0) {
          LayoutAnimation.configureNext({ duration, update: { type: LayoutAnimation.Types.keyboard } });
        }
        return next;
      });
    };
    const onShow = (e: KeyboardEvent) => {
      const keyboardTop = e.endCoordinates.screenY;
      const duration = e.duration ?? 0;
      if (ios) {
        apply(Math.max(0, Dimensions.get('screen').height - keyboardTop), duration);
        return;
      }
      ref.current?.measureInWindow((_x, y, _w, h) => {
        if (!Number.isFinite(y) || !Number.isFinite(h)) return;
        apply(Math.max(0, Math.min(y + h, Dimensions.get('window').height) - keyboardTop), 0);
      });
    };
    const onHide = (e: KeyboardEvent) => apply(0, e.duration ?? 0);
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillChangeFrame' : 'keyboardDidShow', onShow),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', onHide),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  return (
    <View ref={ref} collapsable={false} style={[styles.fill, style, { paddingBottom: inset }]}>
      <View collapsable={false} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
