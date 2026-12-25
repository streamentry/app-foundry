import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { SIDE, useColors } from './look.ts';
import { T } from './T.tsx';

/** Height of the system's title bar. The two systems do not say it, so this is their usual one. */
const BAR = Platform.select({ ios: 44, default: 56 });

/** Keeps what is inside clear of the keyboard, below a title bar. */
export function Clear({ children }: { readonly children: ReactNode }) {
  const { top } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top + BAR} style={{ flex: 1 }}>
      {children}
    </KeyboardAvoidingView>
  );
}

/** A page that scrolls, no wider than is comfortable to read. */
export function Page({ children }: { readonly children: ReactNode }) {
  const inset = useSafeAreaInsets();
  return (
    <Clear>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: 12,
          paddingBottom: inset.bottom + 32,
          paddingStart: SIDE + inset.left,
          paddingEnd: SIDE + inset.right,
        }}
      >
        <View style={{ width: '100%', maxWidth: 640, alignSelf: 'center', gap: 16 }}>
          {children}
        </View>
      </ScrollView>
    </Clear>
  );
}

export function Part({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <View style={{ gap: 10, paddingTop: 8 }}>
      <T as="head" accessibilityRole="header">
        {title}
      </T>
      {children}
    </View>
  );
}

/** Nothing here yet: a picture, one line, and usually the way on. */
export function Nothing({
  icon,
  picture,
  line,
  children,
}: {
  readonly icon?: IconName;
  readonly picture?: ReactNode;
  readonly line: string;
  readonly children?: ReactNode;
}) {
  const p = useColors();
  return (
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 40, paddingHorizontal: SIDE }}>
      {picture ??
        (icon === undefined ? null : <Icon name={icon} size={56} color={p.soft} weight="light" />)}
      <T as="head" style={{ textAlign: 'center' }}>
        {line}
      </T>
      {children}
    </View>
  );
}
