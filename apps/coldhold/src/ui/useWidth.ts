import { useLayoutEffect, useRef, useState, type ComponentRef, type Ref } from 'react';
import type { LayoutChangeEvent, View } from 'react-native';

type ViewRef = ComponentRef<typeof View>;

/**
 * The width of a view, for drawings placed in points; 0 until it is known. Spread `measured` on the view.
 * It is read before the first frame shows; `onLayout` alone comes a moment later, and the drawing would start out empty.
 */
export function useWidth(): { width: number; measured: { ref: Ref<ViewRef>; onLayout: (e: LayoutChangeEvent) => void } } {
  const ref = useRef<ViewRef>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    ref.current?.measure((_x, _y, measuredWidth) => { if (measuredWidth > 0) setWidth(measuredWidth); });
  }, []);
  return { width, measured: { ref, onLayout: (e) => setWidth(e.nativeEvent.layout.width) } };
}
