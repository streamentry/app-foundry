import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { usePaint } from '../ui/style.ts';
import { Txt } from '../ui/Txt.tsx';

/** An untied tag: outline, eyelet, a symbol, one line and at most one hint. */
export function Empty({
  icon,
  line,
  hint,
  children,
}: {
  icon: IconName;
  line: string;
  hint?: string;
  children?: ReactNode;
}) {
  const paint = usePaint();
  return (
    <View
      style={{
        minHeight: 132,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        padding: 18,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: paint.dim,
        borderStartStartRadius: 26,
        borderEndStartRadius: 26,
        borderStartEndRadius: 4,
        borderEndEndRadius: 4,
      }}
    >
      <Icon name={icon} size={44} color={paint.dim} />
      <View style={{ flex: 1, gap: 4 }}>
        <Txt kind="part">{line}</Txt>
        {hint === undefined ? null : <Txt tone="dim">{hint}</Txt>}
        {children}
      </View>
    </View>
  );
}
