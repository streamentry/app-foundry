import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SHELF, SPOKEN } from '../strings.ts';
import { TOUCH, useEdges, useInk } from '../ui/look.ts';
import { IconButton } from '../ui/press.tsx';
import { Words } from '../ui/Words.tsx';

export const VIEWS = ['shelf', 'projects', 'buy'] as const;
export type View3 = (typeof VIEWS)[number];

/** Three words across the top of the front page. The one being read has the running stitch under it. */
export function Masthead({
  now,
  onTurn,
  keys,
}: {
  now: View3;
  onTurn: (to: View3) => void;
  keys?: ReactNode;
}) {
  const ink = useInk();
  const { top } = useSafeAreaInsets();
  return (
    <View
      style={[useEdges(), { paddingTop: top + 4, paddingBottom: 6, backgroundColor: ink.felt }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: TOUCH }}>
        <Words set="small" tone="soft" style={{ flex: 1 }}>
          {SHELF.name}
        </Words>
        {keys}
        <IconButton
          icon="settings"
          label={SPOKEN.settings}
          onPress={() => router.push('/settings')}
        />
      </View>
      <View
        accessibilityRole="tablist"
        style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 22 }}
      >
        {VIEWS.map((view) => {
          const here = view === now;
          return (
            <Pressable
              key={view}
              accessibilityRole="tab"
              accessibilityState={{ selected: here }}
              accessibilityLabel={SHELF.tabs[view]}
              onPress={() => onTurn(view)}
              style={{ minHeight: TOUCH, justifyContent: 'center' }}
            >
              <Words
                set="masthead"
                tone={here ? 'ink' : 'soft'}
                style={here ? undefined : { fontWeight: '400' }}
              >
                {SHELF.tabs[view]}
              </Words>
              <View style={{ flexDirection: 'row', gap: 4, height: 3, marginTop: 2 }}>
                {here
                  ? [0, 1, 2, 3].map((i) => (
                      <View
                        key={i}
                        style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: ink.madder }}
                      />
                    ))
                  : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
