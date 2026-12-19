import { Pressable, ScrollView, Text, View, useColorScheme } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { hapticSelection } from '../src/haptics';
import { t } from '../src/i18n';
import { currentPair, selectUnit } from '../src/state';
import { update, useStore } from '../src/store';
import { dark, light } from '../src/theme';
import { IconButton, SymbolTile } from '../src/ui';
import { category } from '../src/units';

/** The unit list for one side of the current pair. Picking the other side's unit swaps the pair. */
export default function UnitPicker() {
  const ink = useColorScheme() === 'dark' ? dark : light;
  const router = useRouter();
  const { side: raw } = useLocalSearchParams<{ side?: string }>();
  const side = raw === 'to' ? 'to' : 'from';
  const { converter: state } = useStore();
  const selected = currentPair(state)[side];
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <>
      <Stack.Screen options={{
        title: side === 'to' ? t.chooseTo : t.chooseFrom,
        headerRight: () => <IconButton ink={ink} icon="close" label={t.done} tone={ink.signal} onPress={close} />,
      }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 8 }}>
        <Text accessibilityRole="header" style={{ color: ink.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1, paddingHorizontal: 4 }}>
          {t.category[state.category].toLocaleUpperCase()}
        </Text>
        <View style={{ backgroundColor: ink.plate, borderRadius: 18, borderWidth: 1, borderColor: ink.rule, overflow: 'hidden' }}>
          {category(state.category).units.map((u, i) => {
            const on = u.id === selected;
            return (
              <Pressable key={u.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t.unit[u.id]}
                onPress={() => { hapticSelection(); update(selectUnit(state, side, u.id)); close(); }}
                style={({ pressed }) => ({ minHeight: 56, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
                  backgroundColor: on ? ink.signalWash : pressed ? ink.keyPressed : 'transparent', borderTopWidth: i ? 1 : 0, borderColor: ink.rule })}>
                <SymbolTile ink={ink} active={on}>
                  <Text maxFontSizeMultiplier={1.3} style={{ color: on ? ink.onSignal : ink.ink, fontSize: 14, fontWeight: '700' }}>{u.symbol}</Text>
                </SymbolTile>
                <Text style={{ flex: 1, color: ink.ink, fontSize: 17, fontWeight: on ? '700' : '400' }}>{t.unit[u.id]}</Text>
                {on ? <Icon name="check" size={20} color={ink.signal} /> : null}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </>
  );
}
