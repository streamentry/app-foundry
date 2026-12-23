import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@foundry/icons';
import { chooseLanguage, languageChoice, t } from '../src/i18n';
import { ENGLISH_NAMES, LANGUAGES, LANGUAGE_TAGS, type LanguageTag } from '../src/i18n/languages.ts';
import { fonts, MIN_TARGET, radius, space, useHoldTheme } from '../src/ui/theme.ts';
import { Text, TextInput } from '../src/ui/Text';

/** Each language under its own name, so anyone on a shared device can find theirs whatever is showing now. */
export default function Language() {
  const { p } = useHoldTheme();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const needle = query.trim().toLowerCase();
  const tags = LANGUAGE_TAGS.filter((tag) => `${LANGUAGES[tag]} ${ENGLISH_NAMES[tag]} ${tag}`.toLowerCase().includes(needle));
  const data: readonly (LanguageTag | null)[] = needle ? tags : [null, ...tags];
  const pick = async (tag: LanguageTag | null) => {
    if (tag === languageChoice || busy) return;
    setBusy(true);
    try { await chooseLanguage(tag); } finally { setBusy(false); }
  };
  return (
    <FlatList
      testID="languages"
      data={data}
      keyExtractor={(tag) => tag ?? 'device'}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      style={{ backgroundColor: p.canvas }}
      contentContainerStyle={styles.content}
      ListHeaderComponent={(
        <View style={[styles.search, { backgroundColor: p.well }]}>
          {busy ? <ActivityIndicator color={p.accent} /> : <Icon name="search" size={20} color={p.muted} />}
          <TextInput testID="language-search" accessibilityLabel={t('language.search')} value={query} onChangeText={setQuery} placeholder={t('language.search')} placeholderTextColor={p.muted} autoCorrect={false} style={[styles.input, { color: p.ink }]} />
        </View>
      )}
      renderItem={({ item }) => {
        const on = item === languageChoice;
        const name = item ? LANGUAGES[item] : t('language.device');
        return (
          <Pressable testID={`language-${item ?? 'device'}`} accessibilityRole="radio" accessibilityLabel={name} accessibilityLanguage={item ?? undefined} accessibilityState={{ checked: on, selected: on }}
            onPress={() => void pick(item)} style={({ pressed }) => [styles.row, { borderBottomColor: p.rule, backgroundColor: pressed ? p.well : 'transparent' }]}>
            <View style={styles.words}>
              <Text style={[styles.name, { color: on ? p.accent : p.ink, fontWeight: on ? '700' : '500' }]}>{name}</Text>
              {item && ENGLISH_NAMES[item] !== LANGUAGES[item] ? <Text style={[styles.english, { color: p.muted }]}>{ENGLISH_NAMES[item]}</Text> : null}
            </View>
            {on ? <Icon name="check" size={20} color={p.accent} weight="bold" /> : null}
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: space.m, paddingBottom: 48, width: '100%', maxWidth: 760, alignSelf: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: space.s, minHeight: MIN_TARGET + 4, paddingHorizontal: space.m, borderRadius: radius.control, marginBottom: space.s },
  input: { flex: 1, minHeight: MIN_TARGET, fontFamily: fonts.body, fontSize: 17, paddingVertical: 0 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: space.s, paddingHorizontal: space.xs, borderBottomWidth: StyleSheet.hairlineWidth },
  words: { flex: 1 },
  name: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24 },
  english: { fontFamily: fonts.body, fontSize: 14, lineHeight: 19 },
});
