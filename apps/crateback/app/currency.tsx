import { Alert, FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { changeCurrency } from '../src/act.ts';
import { CURRENCIES, decimalsOf, type Currency } from '../src/domain/money.ts';
import { useBook } from '../src/store.ts';
import { Rule, Sheet } from '../src/ui/Paper.tsx';
import { Mark, Say } from '../src/ui/Say.tsx';
import { useMargins, usePalette } from '../src/ui/theme.ts';

const CHOICES: readonly Currency[] = [{ code: '', name: 'No currency' }, ...CURRENCIES];

export default function CurrencyPicker() {
  const p = usePalette();
  const margins = useMargins();
  const { bottom } = useSafeAreaInsets();
  const { book, settings } = useBook();

  const pick = (code: string): void => {
    const apply = (): void => {
      if (changeCurrency(code)) router.back();
    };
    if (code === settings.currency) return router.back();
    if (!book.types.some((t) => t.depositMinor !== null)) return apply();
    const rounds = decimalsOf(code) < decimalsOf(settings.currency);
    Alert.alert(
      'Change the currency?',
      `Your values keep their figures and are not converted.${rounds ? ' Decimals this currency does not use are rounded off.' : ''} Check them under Crate types.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Change', onPress: apply },
      ],
    );
  };

  return (
    <Sheet>
      <FlatList
        data={CHOICES}
        keyExtractor={(c) => c.code}
        ItemSeparatorComponent={Rule}
        contentContainerStyle={{ paddingBottom: bottom + 24 }}
        renderItem={({ item }) => {
          const on = item.code === settings.currency;
          return (
            <Pressable
              accessibilityRole="radio"
              accessibilityLabel={`${item.name} ${item.code}`.trim()}
              accessibilityState={{ checked: on }}
              onPress={() => pick(item.code)}
              style={({ pressed }) => ({
                ...margins,
                minHeight: 56,
                paddingVertical: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 14,
                backgroundColor: pressed ? p.rule : 'transparent',
              })}
            >
              <View style={{ minWidth: 24 }}>
                <Mark name={on ? 'done' : 'todo'} size={20} tone={on ? 'ink' : 'faint'} />
              </View>
              <Say style={{ flex: 1, fontWeight: on ? '700' : '400' }}>{item.name}</Say>
              <Say tone="faint">{item.code}</Say>
            </Pressable>
          );
        }}
      />
    </Sheet>
  );
}
