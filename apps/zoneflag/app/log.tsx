import { View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useKept } from '../src/keep/store.ts';
import { useLook, WIDEST } from '../src/ui/look.ts';
import { newestFirst, RepairRow } from '../src/ui/RepairRow.tsx';
import { Blank } from '../src/ui/Sheet.tsx';
import { Type } from '../src/ui/Type.tsx';
import { sayCost } from '../src/yard/cost.ts';
import { many } from '../src/yard/say.ts';

/** Every repair, the newest on top. */
export default function Log() {
  const look = useLook();
  const inset = useSafeAreaInsets();
  const { repairs } = useKept().yard;
  const spent = repairs.reduce((sum, r) => sum + (r.cost ?? 0), 0);
  return (
    <View style={{ flex: 1, backgroundColor: look.ground, alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: WIDEST }}>
        <FlashList
          data={newestFirst(repairs)}
          keyExtractor={(r) => r.id}
          renderItem={({ item }) => <RepairRow repair={item} about />}
          contentContainerStyle={{ paddingBottom: 24 + inset.bottom }}
          ListHeaderComponent={
            repairs.length === 0 ? null : (
              <View style={{ alignItems: 'center', paddingVertical: 18 }}>
                <Type cut="digits">{many(repairs.length, 'repair')}</Type>
                {spent === 0 ? null : <Type hue="soft">{sayCost(spent)} written down as cost</Type>}
              </View>
            )
          }
          ListEmptyComponent={
            <Blank
              icon="wrench"
              title="No repairs yet"
              hint="Open a flag or a station and tap Log repair."
            />
          }
        />
      </View>
    </View>
  );
}
