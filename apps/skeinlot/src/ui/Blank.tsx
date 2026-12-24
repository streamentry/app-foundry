import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useEdges } from './look.ts';
import { SkeinsToCome } from './Skeins.tsx';
import { Words } from './Words.tsx';

/** Nothing here yet: the skeins to come, one line, one hint and what to do about it. */
export function Blank({
  words: [headline, hint],
  children,
}: {
  words: readonly [string, string] | readonly string[];
  children?: ReactNode;
}) {
  return (
    <View style={[useEdges(), { paddingVertical: 48, gap: 14, alignItems: 'flex-start' }]}>
      <SkeinsToCome />
      <Words set="title" accessibilityRole="header">
        {headline}
      </Words>
      <Words tone="soft">{hint}</Words>
      {children}
    </View>
  );
}
