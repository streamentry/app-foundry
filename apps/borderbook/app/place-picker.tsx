import { useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { Icon } from '@foundry/icons';
import { Button, EmptyState, Row } from '../src/ui/components';
import { Field } from '../src/ui/fields';
import { allPlaces } from '../src/ui/format';
import { finishPick, peekPicker } from '../src/ui/placeBridge';
import { space, useBorderTheme } from '../src/ui/theme';
import { hapticSelection } from '../src/ui/haptics';
import { KeyboardFill } from '../src/ui/KeyboardFill';

/** Search and choose places by name or code. A single choice closes at once; several are confirmed with Done. */
export default function PlacePicker() {
  const { p } = useBorderTheme();
  const open = peekPicker();
  const multiple = open?.multiple ?? false;
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState<readonly string[]>(open?.initial ?? []);

  useEffect(() => () => finishPick(null), []);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? allPlaces().filter((x) => x.name.toLowerCase().includes(q) || x.code.toLowerCase() === q) : allPlaces();
  }, [query]);

  const choose = (code: string) => {
    hapticSelection();
    if (!multiple) {
      finishPick([code]);
      router.back();
      return;
    }
    setChosen((cur) => (cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code]));
  };

  const done = () => { finishPick([...chosen]); router.back(); };

  return (
    <View style={[styles.fill, { backgroundColor: p.canvas }]}>
      <KeyboardFill>
        <View style={styles.search}>
          <Field label="Search" icon="search" value={query} onChangeText={setQuery} placeholder="Name or two-letter code" autoCorrect={false} autoCapitalize="none" />
        </View>
        <FlashList
          data={shown}
          keyExtractor={(x) => x.code}
          keyboardShouldPersistTaps="handled"
          extraData={chosen}
          renderItem={({ item }) => (
            <Row
              title={item.name}
              subtitle={item.code}
              accessibilityLabel={`${item.name}, ${item.code}${chosen.includes(item.code) ? ', chosen' : ''}`}
              onPress={() => choose(item.code)}
              trailing={chosen.includes(item.code) ? <Icon name="ok" size={22} color={p.accent} weight="semibold" /> : null}
            />
          )}
          ListEmptyComponent={<EmptyState icon="search" title="No match" />}
          contentContainerStyle={styles.list}
        />
        {multiple ? (
          <View style={[styles.footer, { borderTopColor: p.rule }]}>
            <Button icon="done" label="Done" accessibilityLabel={`Use ${chosen.length} chosen places`} onPress={done} />
          </View>
        ) : null}
      </KeyboardFill>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  search: { paddingHorizontal: 20, paddingTop: space.l },
  list: { paddingHorizontal: 20, paddingBottom: space.l },
  footer: { paddingHorizontal: 20, paddingTop: space.s, paddingBottom: space.l, borderTopWidth: StyleSheet.hairlineWidth },
});
