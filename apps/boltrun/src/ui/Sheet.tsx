import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, View } from 'react-native';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@foundry/icons';
import { useColors, useSides } from './looks.ts';
import { Print } from './Print.tsx';

/** A page of the book: content that scrolls and, at the foot, what to do with it. */
export function Sheet({
  children,
  foot,
}: {
  readonly children: ReactNode;
  readonly foot?: ReactNode;
}) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={useHeaderHeight()}
      style={{ flex: 1, backgroundColor: colors.table }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: foot ? 28 : bottom + 28 }}
      >
        {children}
      </ScrollView>
      {foot ? <Foot>{foot}</Foot> : null}
    </KeyboardAvoidingView>
  );
}
export function Foot({ children }: { readonly children: ReactNode }) {
  const colors = useColors();
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[
        useSides(),
        {
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 14,
          paddingTop: 10,
          paddingBottom: Math.max(10, bottom),
          borderTopWidth: 1,
          borderColor: colors.line,
          backgroundColor: colors.table,
        },
      ]}
    >
      {children}
    </View>
  );
}

/** One part of a page, divided from the next by a hairline. */
export function Block({
  children,
  last = false,
}: {
  readonly children: ReactNode;
  readonly last?: boolean;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        useSides(),
        { gap: 12, paddingVertical: 18, borderBottomWidth: last ? 0 : 1, borderColor: colors.line },
      ]}
    >
      {children}
    </View>
  );
}

/** Something the owner should know, with a symbol in front of it. */
export function Notice({
  icon,
  tone = 'chalk',
  children,
}: {
  readonly icon: IconName;
  readonly tone?: 'chalk' | 'good' | 'stop' | 'ink';
  readonly children: string;
}) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: 'row', gap: 9, alignItems: 'flex-start' }}>
      <Icon name={icon} size={18} color={colors[tone]} style={{ marginTop: 1 }} />
      <Print tone={tone} grow accessibilityLiveRegion="polite">
        {children}
      </Print>
    </View>
  );
}
