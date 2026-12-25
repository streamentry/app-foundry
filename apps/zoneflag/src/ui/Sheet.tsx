import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { EDGE, useLook, WIDEST } from './look.ts';
import { Type } from './Type.tsx';

/** A page that is not the yard. Its main button lies at the foot and stays there. */
export function Sheet({ children, foot }: { children: ReactNode; foot?: ReactNode }) {
  const look = useLook();
  const { left, right, bottom } = useSafeAreaInsets();
  const sides = { paddingLeft: EDGE + left, paddingRight: EDGE + right };
  const column = { width: '100%', maxWidth: WIDEST, alignSelf: 'center' } as const;
  return (
    <View style={{ flex: 1, backgroundColor: look.ground }}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{ ...sides, paddingTop: 10, paddingBottom: 28 + bottom }}
      >
        <View style={{ ...column, gap: 22 }}>{children}</View>
      </ScrollView>
      {foot === undefined ? null : (
        <View
          style={{
            ...sides,
            paddingTop: 10,
            paddingBottom: Math.max(14, bottom),
            backgroundColor: look.panel,
            borderTopWidth: 1,
            borderColor: look.line,
          }}
        >
          <View style={column}>{foot}</View>
        </View>
      )}
    </View>
  );
}

/** Things that belong together, with a few words over them. `bare` leaves out the panel. */
export function Group({
  name,
  children,
  bare = false,
}: {
  name?: string;
  children: ReactNode;
  bare?: boolean;
}) {
  const look = useLook();
  return (
    <View style={{ gap: 8 }}>
      {name === undefined ? null : (
        <Type cut="small" hue="soft" accessibilityRole="header" style={{ fontWeight: '600' }}>
          {name}
        </Type>
      )}
      {bare ? (
        children
      ) : (
        <View style={{ backgroundColor: look.panel, borderRadius: 14, overflow: 'hidden' }}>
          {children}
        </View>
      )}
    </View>
  );
}

/** Nothing here yet: a symbol, a line, a hint and what to do. */
export function Blank({
  icon,
  title,
  hint,
  children,
}: {
  icon: IconName;
  title: string;
  hint: string;
  children?: ReactNode;
}) {
  const look = useLook();
  return (
    <View style={{ alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 16 }}>
      <Icon name={icon} size={56} color={look.press} weight="light" />
      <Type cut="name" style={{ textAlign: 'center' }}>
        {title}
      </Type>
      <Type hue="soft" style={{ textAlign: 'center' }}>
        {hint}
      </Type>
      {children === undefined ? null : <View style={{ marginTop: 10, gap: 8 }}>{children}</View>}
    </View>
  );
}

/** For a page whose flag, view or station was deleted meanwhile. */
export const NotHere = () => (
  <Sheet>
    <Blank icon="flag" title="No longer here" hint="It was deleted. Go back to the yard." />
  </Sheet>
);
