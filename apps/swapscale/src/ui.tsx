import type { ReactNode } from 'react';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@foundry/icons';
import type { Ink } from './palette';

interface IconButtonProps {
  ink: Ink;
  icon: IconName;
  /** Spoken name; the button has no visible text. */
  label: string;
  onPress: () => void;
  tone?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/** A 48 × 48 icon-only button with a spoken label and a pressed tint. */
export function IconButton({ ink, icon, label, onPress, tone, size = 22, style }: IconButtonProps) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4}
      style={({ pressed }) => [{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center',
        backgroundColor: pressed ? ink.keyPressed : 'transparent' }, style]}>
      <Icon name={icon} size={size} color={tone ?? ink.ink} />
    </Pressable>
  );
}

/** A rounded symbol tile: the leading visual of plates and ladder rows. */
export function SymbolTile({ ink, children, active }: { ink: Ink; children: ReactNode; active?: boolean }) {
  return (
    <View style={{ minWidth: 52, height: 36, paddingHorizontal: 8, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
      backgroundColor: active ? ink.signal : ink.plateRaised, borderWidth: active ? 0 : 1, borderColor: ink.rule }}>
      {children}
    </View>
  );
}
