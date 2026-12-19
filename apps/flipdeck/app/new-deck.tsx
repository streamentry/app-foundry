import { useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Icon } from '@foundry/icons';
import { cleanDeckName, FieldError, MAX_DECKS } from '../src/domain';
import { t as S } from '../src/i18n';
import { hapticSuccess } from '../src/haptics';
import { addDeck, getDecks, renameDeck } from '../src/store';
import { display, useTone } from '../src/theme';
import { Button, COLUMN, Section } from '../src/ui';

const newId = () => 'd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

export default function NewDeck() {
  const t = useTone();
  const router = useRouter();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const existing = editId ? getDecks().find((d) => d.id === editId) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    try {
      if (existing) { renameDeck(existing.id, cleanDeckName(name)); hapticSuccess(); router.back(); return; }
      const id = newId();
      if (!addDeck({ id, name: cleanDeckName(name), cards: [] })) { setError(S.deckLimit(MAX_DECKS)); return; }
      hapticSuccess();
      router.replace({ pathname: '/deck', params: { id } });
    } catch (e) {
      setError(e instanceof FieldError ? S.fieldError(e.code, e.max) : S.saveDeckFailed);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ ...COLUMN, padding: 20, gap: 24 }} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: existing ? S.renameDeckTitle : S.newDeckTitle }} />
      <Section t={t} title={S.deckName}>
        <View style={{ backgroundColor: t.card, borderRadius: 16, borderWidth: 1, borderColor: t.line, paddingHorizontal: 16 }}>
          <TextInput value={name} onChangeText={(v) => { setName(v); setError(null); }} placeholder={S.deckNamePlaceholder} placeholderTextColor={t.muted}
            maxLength={40} autoFocus returnKeyType="done" onSubmitEditing={save} accessibilityLabel={S.deckName}
            style={{ minHeight: 52, color: t.ink, fontSize: 20, fontWeight: '700', fontFamily: display }} />
        </View>
      </Section>
      {error ? (
        <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Icon name="warning" size={18} color={t.again} />
          <Text style={{ color: t.again, fontSize: 15, fontWeight: '600', flex: 1 }}>{error}</Text>
        </View>
      ) : null}
      <Button t={t} icon="save" label={existing ? S.save : S.create} onPress={save} />
    </ScrollView>
  );
}
