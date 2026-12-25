import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { Gap, SideMark } from './Frames.tsx';
import { GUTTER, useTint } from './look.ts';
import { Column } from './Page.tsx';
import { Say } from './Say.tsx';

/** A page that has nothing to show yet, or cannot: a large symbol, one line, one hint and what to do. */
export function Notice({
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
  const tint = useTint();
  return (
    <Column gap={16}>
      <View style={{ alignItems: 'center', gap: 12, paddingTop: 48 }}>
        <Icon name={icon} size={56} color={tint.dim} weight="light" />
        <Say kind="name" style={{ textAlign: 'center' }}>
          {title}
        </Say>
        <Say tone="dim" style={{ textAlign: 'center' }}>
          {hint}
        </Say>
      </View>
      {children}
    </Column>
  );
}

const EMPTY_HEIGHT = 170;
/** Before the first hire: the pair that every hire will fill. */
export function EmptyPair() {
  const half = (side: 'out' | 'back') => (
    <View style={{ flex: 1, gap: 6 }}>
      <Gap height={EMPTY_HEIGHT} />
      <View style={{ paddingHorizontal: 8 }}>
        <SideMark side={side} />
      </View>
    </View>
  );
  return (
    <View style={{ gap: 28, paddingTop: 24 }}>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <View style={{ flexDirection: 'row', gap: GUTTER }}>
          {half('out')}
          {half('back')}
        </View>
      </View>
      <Column gap={4}>
        <Say kind="title">Nothing hired yet</Say>
        <Say tone="dim">Photograph it before it leaves the yard, and again when it comes back.</Say>
      </Column>
    </View>
  );
}
