import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { IconName } from '@foundry/icons';
import { Mark, Say } from './Say.tsx';

/** An empty screen: what is missing, one hint, and the way on. */
export function Blank({
  icon,
  line,
  hint,
  children,
}: {
  icon: IconName;
  line: string;
  hint: string;
  children?: ReactNode;
}) {
  return (
    <View style={{ paddingVertical: 48, paddingHorizontal: 16, alignItems: 'center', gap: 10 }}>
      <Mark name={icon} size={72} tone="faint" />
      <Say kind="name" style={{ textAlign: 'center' }}>
        {line}
      </Say>
      <Say tone="faint" style={{ textAlign: 'center' }}>
        {hint}
      </Say>
      {children === undefined ? null : (
        <View style={{ marginTop: 14, gap: 10, alignSelf: 'stretch' }}>{children}</View>
      )}
    </View>
  );
}
