import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@foundry/icons';
import { open, useShop } from '../shop/store.ts';
import { DO, STUCK } from '../words.ts';
import { TapeButton } from './Controls.tsx';
import { useColors, useSides } from './looks.ts';
import { Print } from './Print.tsx';

/** Instead of the whole app, while the book cannot be opened. Nothing is written from here. */
export function Stuck() {
  const colors = useColors();
  const { top } = useSafeAreaInsets();
  const newer = useShop().trouble === 'newer';
  const [title, body] = newer ? STUCK.newer : STUCK.storage;
  return (
    <View
      style={[
        useSides(),
        { flex: 1, paddingTop: top + 90, gap: 16, backgroundColor: colors.table },
      ]}
    >
      <Icon name={newer ? 'restore' : 'locked'} size={54} color={colors.chalk} />
      <Print as="heading" accessibilityRole="header">
        {title}
      </Print>
      <Print tone="chalk">{body}</Print>
      {newer ? null : (
        <View style={{ flexDirection: 'row' }}>
          <TapeButton label={DO.tryAgain} icon="undo" onPress={open} />
        </View>
      )}
    </View>
  );
}
