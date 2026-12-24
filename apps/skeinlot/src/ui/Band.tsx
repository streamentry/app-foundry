import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useEdges, useInk } from './look.ts';

/** A printed paper band. It runs off both edges of the screen, as if it went round the back. */
export function Band({ children, gap = 10 }: { children: ReactNode; gap?: number }) {
  const ink = useInk();
  const edges = useEdges();
  const line = { height: 1, backgroundColor: ink.rule } as const;
  return (
    <View style={{ backgroundColor: ink.band }}>
      <View style={line} />
      <View style={[line, { marginTop: 3 }]} />
      <View style={[edges, { paddingVertical: 16, gap }]}>{children}</View>
      <View style={line} />
    </View>
  );
}
