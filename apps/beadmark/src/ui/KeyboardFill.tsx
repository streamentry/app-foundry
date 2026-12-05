import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

/**
 * KeyboardAvoidingView measures its frame relative to its parent, so under a stack header or inside a
 * modal sheet it under-pads by that offset and the keyboard covers the footer. This measures the view's
 * position in the window and passes it as `keyboardVerticalOffset`. It measures again after layout
 * settles (sheets animate in) and after each keyboard hide.
 */
export function KeyboardFill({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [offset, setOffset] = useState(0);
  const measure = useCallback(() => {
    ref.current?.measureInWindow((_x, y) => {
      if (Number.isFinite(y)) setOffset((prev) => (Math.abs(prev - y) < 1 ? prev : Math.max(0, y)));
    });
  }, []);
  useEffect(() => {
    const settle = setTimeout(measure, 450);
    const hide = Keyboard.addListener('keyboardDidHide', measure);
    return () => {
      clearTimeout(settle);
      hide.remove();
    };
  }, [measure]);
  return (
    <View ref={ref} collapsable={false} onLayout={measure} style={styles.fill}>
      <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={offset} style={[styles.fill, style]}>
        {children}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
