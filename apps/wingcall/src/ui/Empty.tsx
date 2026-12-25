import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import { blockHeight } from '../domain/drag.ts';
import { useInk } from './look.ts';
import { Say } from './Say.tsx';

/** Three empty blocks on the rule, waiting; one line, one hint, and what to do about it. */
export function Empty({
  icon,
  title,
  body,
  children,
}: {
  icon: IconName;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  const ink = useInk();
  return (
    <View style={{ gap: 14, paddingVertical: 24 }}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{
          borderStartWidth: 2,
          borderColor: ink.pencil,
          marginStart: 40,
          gap: 8,
          paddingVertical: 8,
        }}
      >
        {[60, 200, 90].map((seconds, i) => (
          <View
            key={seconds}
            style={{
              height: blockHeight(seconds) * 0.6,
              width: '78%',
              borderTopEndRadius: 12,
              borderBottomEndRadius: 12,
              borderWidth: 1.5,
              borderStartWidth: 0,
              borderStyle: 'dashed',
              borderColor: ink.pencil,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {i === 1 ? <Icon name={icon} size={34} color={ink.cue} /> : null}
          </View>
        ))}
      </View>
      <Say as="title" accessibilityRole="header">
        {title}
      </Say>
      <Say shade="pencil">{body}</Say>
      {children}
    </View>
  );
}
