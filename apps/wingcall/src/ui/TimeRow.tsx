import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useLarge, useMargin } from './look.ts';
import { Say, type Shade } from './Say.tsx';

/** A clock time in the margin and what belongs to it beside it, or under it when the text is very large. */
export function TimeRow({
  time,
  shade = 'pencil',
  spoken = true,
  children,
}: {
  time: string;
  shade?: Shade;
  /** Read as one element: the time, then the rest. */
  spoken?: boolean;
  children: ReactNode;
}) {
  const large = useLarge();
  const margin = useMargin();
  return (
    <View
      accessible={spoken}
      style={{ flexDirection: large ? 'column' : 'row', paddingVertical: 5, gap: large ? 2 : 0 }}
    >
      <Say
        as="time"
        shade={shade}
        style={{ writingDirection: 'ltr', paddingTop: 3, ...(large ? {} : { width: margin }) }}
      >
        {time}
      </Say>
      <View style={large ? undefined : { flex: 1 }}>{children}</View>
    </View>
  );
}
